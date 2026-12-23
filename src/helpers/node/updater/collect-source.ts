import {
    decideDisneyOrder,
    disneyOrderPage,
    disneyOrderStateKey,
    parseDisneyOrder,
    type DisneyOrder,
    type FindPage,
    type SourceDecision,
} from '~/src/helpers/node/updater/disney-order.ts'
import {
    fetchWikipediaHtml,
    type FetchLike,
} from '~/src/helpers/node/updater/fetch-source.ts'
import {
    decideMcuReleases,
    mcuReleasesPage,
    mcuReleasesStateKey,
    parseMcuReleases,
    type McuReleases,
} from '~/src/helpers/node/updater/mcu-releases.ts'
import type { UpdateState } from '~/src/helpers/node/updater/state.ts'

export interface SourceReport {
    name: string
    // refused: the source failed or looked wrong, so the data we had was kept
    // unused: the same, but another source took its place
    status: 'updated' | 'unchanged' | 'waiting' | 'refused' | 'skipped' | 'unused'
    notes: string[]
    // Date of the data now in use
    dataFrom?: string
    failingSince?: string
}

// Runs one source on its own. Whatever goes wrong in it ends here,
// with the last good data still in place.
export async function runSource ( { key, name, state, run }: {
    key: string
    name: string
    state: UpdateState
    run: () => Promise<Omit<SourceReport, 'name'>>
} ): Promise<SourceReport> {
    let report: Omit<SourceReport, 'name'>

    try {
        report = await run()
    }
    catch ( error ) {
        report = {
            status: 'refused',
            notes: [ `Kept what we had: ${ ( error as Error ).message }.` ],
        }
    }

    if ( report.status === 'refused' ) {
        return { name, ...report, failingSince: state.markFailing( key ) }
    }

    if ( report.status !== 'skipped' ) {
        state.markWorking( key )
    }

    return { name, ...report }
}

export interface CollectOptions<Data> {
    // The last good data, or null on the very first run
    previous: Data | null
    state: UpdateState
    fetcher?: FetchLike
    // Stores newly accepted data. If this fails, the last good data stays in use.
    save?: ( data: Data ) => Promise<unknown>
}

async function collectWikipediaSource<Parsed, Data extends { acceptedAt: string }> ( {
    key,
    name,
    page,
    parse,
    decide,
    previous,
    state,
    fetcher,
    save,
}: CollectOptions<Data> & {
    key: string
    name: string
    page: string
    parse: ( html: string ) => Parsed
    decide: ( previous: Data | null, parsed: Parsed, state: UpdateState ) => SourceDecision<Data>
} ) {
    let data = previous

    const report = await runSource( {
        key,
        name,
        state,
        run: async () => {
            const decision = decide( previous, parse( await fetchWikipediaHtml( page, fetcher ) ), state )

            if ( decision.status === 'updated' ) {
                await save?.( decision.data )
            }

            data = decision.data

            return {
                status: decision.status,
                notes: decision.notes,
            }
        },
    } )

    return {
        data,
        report: { ...report, dataFrom: data?.acceptedAt },
    }
}

// One run: fetch, parse, compare with the last good data and accept or refuse.
// Changes the state in place. Whoever calls this stores the state afterwards.
export function collectMcuReleases ( options: CollectOptions<McuReleases> ) {
    return collectWikipediaSource( {
        ...options,
        key: mcuReleasesStateKey,
        name: 'MCU release dates (Wikipedia)',
        page: mcuReleasesPage,
        parse: html => parseMcuReleases( html ),
        decide: decideMcuReleases,
    } )
}

export function collectDisneyOrder ( { findPage, ...options }: CollectOptions<DisneyOrder> & {
    findPage?: FindPage
} ) {
    return collectWikipediaSource( {
        ...options,
        key: disneyOrderStateKey,
        name: 'Disney+ order (Wikipedia)',
        page: disneyOrderPage,
        parse: html => parseDisneyOrder( html, options.previous?.entries ),
        decide: ( previous, entries, state ) => decideDisneyOrder( previous, entries, state, findPage ),
    } )
}
