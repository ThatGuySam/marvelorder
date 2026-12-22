// Plain, honest requests: a named client, one request at a time, a size cap,
// and a few spaced retries for errors that tend to pass.

const userAgent = 'release-list-updater/1.0 (low-volume scheduled job)'

const timeoutMs = 30_000
const maxAttempts = 3
const maxBytes = 8_000_000

export type FetchLike = ( url: string, init?: RequestInit ) => Promise<Response>

export interface FetchSourceOptions {
    // Shown in errors instead of the URL, which can hold a key
    label: string
    fetcher?: FetchLike
    headers?: Record<string, string>
    attempts?: number
    backoffMs?: number
}

export function sleep ( ms: number ) {
    return new Promise( resolve => setTimeout( resolve, ms ) )
}

export function getRetryAfterMs ( retryAfter: string | null, now = Date.now() ) {
    const value = ( retryAfter || '' ).trim()

    if ( value.length === 0 ) {
        return 0
    }

    const seconds = Number( value )

    if ( Number.isFinite( seconds ) ) {
        return Math.max( 0, seconds * 1000 )
    }

    const date = Date.parse( value )

    return Number.isNaN( date ) ? 0 : Math.max( 0, date - now )
}

class PermanentFetchError extends Error {}

export async function fetchJson ( url: string, {
    label,
    fetcher = fetch,
    headers = {},
    attempts = maxAttempts,
    backoffMs = 5_000,
}: FetchSourceOptions ): Promise<any> {
    let lastMessage = ''

    for ( let attempt = 1; attempt <= attempts; attempt++ ) {
        let retryAfterMs = 0

        try {
            const response = await fetcher( url, {
                headers: {
                    'User-Agent': userAgent,
                    'Accept': 'application/json',
                    ...headers,
                },
                signal: AbortSignal.timeout( timeoutMs ),
            } )

            if ( response.ok ) {
                const text = await response.text()

                if ( text.length > maxBytes ) {
                    throw new PermanentFetchError( `${ label } sent more than ${ maxBytes } characters` )
                }

                try {
                    return JSON.parse( text )
                }
                catch {
                    throw new PermanentFetchError( `${ label } did not send JSON` )
                }
            }

            lastMessage = `${ label } answered HTTP ${ response.status }`
            retryAfterMs = getRetryAfterMs( response.headers.get( 'retry-after' ) )

            if ( response.status !== 429 && response.status < 500 ) {
                throw new PermanentFetchError( lastMessage )
            }
        }
        catch ( error ) {
            if ( error instanceof PermanentFetchError ) {
                throw error
            }

            // Only the error name. Messages from fetch can repeat the URL.
            lastMessage = `${ label } could not be reached (${ ( error as Error )?.name || 'unknown error' })`
        }

        if ( attempt < attempts ) {
            // Never sit through a very long Retry-After. The next scheduled run will try again.
            await sleep( Math.min( Math.max( retryAfterMs, backoffMs * 2 ** ( attempt - 1 ) ), 60_000 ) )
        }
    }

    throw new Error( lastMessage )
}

export async function fetchWikipediaHtml ( page: string, fetcher?: FetchLike ) {
    const url = new URL( 'https://en.wikipedia.org/w/api.php' )

    url.search = new URLSearchParams( {
        action: 'parse',
        format: 'json',
        formatversion: '2',
        prop: 'text',
        redirects: '1',
        page,
    } ).toString()

    const data = await fetchJson( String( url ), {
        label: 'Wikipedia',
        fetcher,
    } )

    const html = data?.parse?.text

    if ( typeof html !== 'string' || html.length === 0 ) {
        throw new Error( `Wikipedia did not return "${ page }" (${ data?.error?.code || 'no content' })` )
    }

    return html
}
