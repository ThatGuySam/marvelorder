import fs from 'fs-extra'
import slugify from 'slugify'

import {
    markdownStorePath,
    storePath,
    TMDB_COMPANIES,
    TMDB_LISTS,
} from '~/src/config.ts'
import { makeListingEndpoint } from '~/src/helpers/listing.ts'
import {
    getPartsFromMarkdown,
    makeTMDbMarkdownSection,
    upsertListingMarkdown,
} from '~/src/helpers/markdown-page.ts'
import { listingMerger } from '~/src/helpers/node/listing.ts'
import {
    getListingFromFile,
    makeTomlFromListingData,
} from '~/src/helpers/node/listing-files.ts'
import { byPremiere } from '~/src/helpers/sort.ts'
import {
    fetchJson,
    sleep,
    type FetchLike,
} from '~/src/helpers/node/updater/fetch-source.ts'
import {
    confirmHours,
    slowConfirmHours,
    type UpdateState,
} from '~/src/helpers/node/updater/state.ts'
import { getDaysBetween } from '~/src/helpers/node/updater/release-date.ts'
import { getTitleKey } from '~/src/helpers/node/updater/title-key.ts'

export const tmdbListingsPath = `${ storePath }/listings.json`

export const tmdbReportPath = `${ storePath }/tmdb-regression-report.json`

export const tmdbStateKey = 'tmdb'

// The fields we store. Anything TMDB adds later stays out until we want it.
const storedFields = [
    'adult',
    'backdrop_path',
    'genre_ids',
    'id',
    'origin_country',
    'original_language',
    'original_title',
    'original_name',
    'overview',
    'poster_path',
    'release_date',
    'first_air_date',
    'name',
    'title',
    'video',
    'vote_average',
    'media_type',
]

// TMDB sometimes blanks these for a while. An empty value never replaces a real one.
const protectedFields = [
    'overview',
    'poster_path',
    'backdrop_path',
    'release_date',
    'first_air_date',
]

export interface TmdbListing {
    id: number
    title: string
    name?: string
    slug: string
    tags: string[]
    media_type?: string
    adult?: boolean
    release_date?: string
    first_air_date?: string
    [ key: string ]: any
}

type MediaType = 'movie' | 'tv'

function makeTmdbSlug ( title: string ) {
    return slugify( title, {
        lower: true,
        remove: /[^a-zA-Z\d\s\-]/g,
    } )
}

function getMediaType ( listing: Partial<TmdbListing> ): MediaType {
    if ( listing.tags?.includes( 'tv' ) || listing.media_type === 'tv' ) {
        return 'tv'
    }

    if ( listing.tags?.includes( 'movie' ) || listing.media_type === 'movie' ) {
        return 'movie'
    }

    return typeof listing.first_air_date === 'string' || !!listing.name ? 'tv' : 'movie'
}

// TMDB numbers movies and shows separately, so an id alone is not enough
function getIdentity ( listing: Partial<TmdbListing> ) {
    return `${ getMediaType( listing ) }:${ listing.id }`
}

function getDate ( listing: TmdbListing ) {
    return String( listing.release_date || listing.first_air_date || '' )
}

export interface TmdbFetchOptions {
    apiKey: string
    fetcher?: FetchLike
    // TMDB allows far more. There is no hurry.
    minIntervalMs?: number
    backoffMs?: number
}

export async function fetchTmdbListings ( {
    apiKey,
    fetcher,
    minIntervalMs = 2_000,
    backoffMs = 2_000,
}: TmdbFetchOptions ): Promise<TmdbListing[]> {
    // TMDB hands out a short key and a long token, and either may be configured
    const isToken = apiKey.length > 40
    let lastRequestAt = 0

    async function fetchPages ( endpoint: string, { params = {}, listKey = 'results', tags = [] as string[] } ) {
        const found = new Map<string, TmdbListing>()

        for ( let page = 1, totalPages = 1; page <= totalPages; page++ ) {
            await sleep( Math.max( 0, lastRequestAt + minIntervalMs - Date.now() ) )
            lastRequestAt = Date.now()

            const url = new URL( `https://api.themoviedb.org${ endpoint }` )

            url.search = new URLSearchParams( {
                ...params,
                page: String( page ),
                ...( isToken ? {} : { api_key: apiKey } ),
            } ).toString()

            const data = await fetchJson( String( url ), {
                label: `TMDB ${ endpoint }`,
                fetcher,
                attempts: 5,
                backoffMs,
                headers: isToken ? { Authorization: `Bearer ${ apiKey }` } : {},
            } )

            if ( !Array.isArray( data?.[ listKey ] ) ) {
                throw new Error( `TMDB ${ endpoint } sent no ${ listKey }` )
            }

            for ( const result of data[ listKey ] ) {
                const title = result.name || result.title

                if ( typeof result.id !== 'number' || typeof title !== 'string' || title.trim().length === 0 ) {
                    continue
                }

                const listing: TmdbListing = {
                    ...Object.fromEntries( Object.entries( result ).filter( ( [ key ] ) => storedFields.includes( key ) ) ),
                    id: result.id,
                    title,
                    slug: makeTmdbSlug( title ),
                    tags,
                }

                const identity = getIdentity( listing )

                if ( !found.has( identity ) ) {
                    found.set( identity, listing )
                }
            }

            totalPages = data.total_pages || 1
        }

        return found
    }

    const fromCompanies = new Map<string, TmdbListing>()
    const fromLists = new Map<string, TmdbListing>()

    const mergeInto = ( target: Map<string, TmdbListing>, found: Map<string, TmdbListing> ) => {
        for ( const [ identity, listing ] of found ) {
            target.set( identity, listingMerger( listing, target.get( identity ) || {} ) as TmdbListing )
        }
    }

    for ( const company of TMDB_COMPANIES ) {
        for ( const type of [ 'movie', 'tv' ] ) {
            mergeInto( fromCompanies, await fetchPages( `/3/discover/${ type }`, {
                params: { with_companies: company.id },
                tags: [ type, `company-${ company.id }` ],
            } ) )
        }
    }

    for ( const list of TMDB_LISTS ) {
        mergeInto( fromLists, await fetchPages( `/3/list/${ list.id }`, {
            listKey: 'items',
            tags: [ `list-${ list.id }` ],
        } ) )
    }

    const listings = new Map( fromCompanies )

    for ( const [ identity, listing ] of fromLists ) {
        listings.set( identity, listingMerger( listings.get( identity ) || {}, listing ) as TmdbListing )
    }

    return sortListings( Array.from( listings.values() ) )
}

function sortListings ( listings: TmdbListing[] ) {
    return listings
        .sort( ( listingA, listingB ) => listingA.id - listingB.id )
        .sort( byPremiere as any )
}

function normalizeTitleForAudit ( title: string ) {
    return makeTmdbSlug( title )
        .replace( /^marvels-/, '' )
        .replace( /^the-/, '' )
        .replace( /^(marvel-studios-)?assembled-the-making-of-/, '' )
        .replace( /^the-making-of-/, '' )
}

export function isSuspiciousTitleChange ( previousTitle: string, nextTitle: string ) {
    const previous = normalizeTitleForAudit( previousTitle )
    const next = normalizeTitleForAudit( nextTitle )

    if ( previous.includes( next ) || next.includes( previous ) ) {
        return false
    }

    const previousWords = new Set( previous.split( '-' ).filter( Boolean ) )
    const nextWords = new Set( next.split( '-' ).filter( Boolean ) )
    const sharedCount = Array.from( previousWords ).filter( word => nextWords.has( word ) ).length

    return sharedCount / new Set( [ ...previousWords, ...nextWords ] ).size < 0.5
}

function makeTmdbReport ( { previousListings, nextListings, missing, newlyMissing, now }: {
    previousListings: TmdbListing[]
    nextListings: TmdbListing[]
    // Left out of TMDB's answer, but still in the next listings
    missing: TmdbListing[]
    newlyMissing: number
    now: Date
} ) {
    const nextByIdentity = new Map( nextListings.map( listing => [ getIdentity( listing ), listing ] ) )
    const nextIds = new Map( nextListings.map( listing => [ listing.id, listing ] ) )

    const missingIds = missing.map( listing => ( {
        id: listing.id,
        title: listing.title,
        type: getMediaType( listing ),
        date: getDate( listing ),
    } ) )
    const titleChanges: any[] = []
    const suspiciousTitleChanges: any[] = []
    const typeChanges: any[] = []
    const dateCleared: any[] = []
    const adultFlagFlips: any[] = []

    for ( const previous of previousListings ) {
        const { id, title } = previous
        const next = nextByIdentity.get( getIdentity( previous ) )

        // The same title under its other type. Nothing else ever leaves the listings.
        if ( !next ) {
            typeChanges.push( { id, title, previousType: getMediaType( previous ), nextType: getMediaType( nextIds.get( id ) || {} ) } )
            continue
        }

        if ( title !== next.title ) {
            const change = {
                id,
                previousTitle: title,
                nextTitle: next.title,
                previousDate: getDate( previous ),
                nextDate: getDate( next ),
            }

            titleChanges.push( change )

            if ( isSuspiciousTitleChange( title, next.title ) ) {
                suspiciousTitleChanges.push( change )
            }
        }

        if ( getDate( previous ) && !getDate( next ) ) {
            dateCleared.push( { id, title: next.title, previousDate: getDate( previous ) } )
        }

        if ( !!previous.adult !== !!next.adult ) {
            adultFlagFlips.push( { id, title: next.title, previousAdult: !!previous.adult, nextAdult: !!next.adult } )
        }
    }

    return {
        generatedAt: now.toISOString(),
        counts: {
            previousListings: previousListings.length,
            nextListings: nextListings.length,
            missingIds: missingIds.length,
            newlyMissing,
            titleChanges: titleChanges.length,
            suspiciousTitleChanges: suspiciousTitleChanges.length,
            typeChanges: typeChanges.length,
            dateCleared: dateCleared.length,
            adultFlagFlips: adultFlagFlips.length,
        },
        missingIds,
        titleChanges,
        suspiciousTitleChanges,
        typeChanges,
        dateCleared,
        adultFlagFlips,
    }
}

export type TmdbReport = ReturnType<typeof makeTmdbReport>

// What one run may change. The allowance grows with the time since the last accepted pull,
// so a long gap does not lock the updater out, but it never passes a tenth of the catalog.
export function findBrokenBudget ( report: TmdbReport, daysSinceLastPull: number ) {
    const { counts } = report
    const ceiling = Math.max( 5, Math.floor( counts.previousListings / 10 ) )
    const allow = ( base: number, perMonth: number ) => Math.min( ceiling, base + Math.floor( daysSinceLastPull / 30 * perMonth ) )

    const budgets: Array<[ string, number, number ]> = [
        [ 'titles disappeared', counts.newlyMissing, allow( 5, 1 ) ],
        [ 'titles were renamed', counts.titleChanges, allow( 8, 3 ) ],
        [ 'titles changed between movie and show', counts.typeChanges, 1 ],
        [ 'adult flags flipped', counts.adultFlagFlips, 1 ],
        [ 'titles were added', counts.nextListings - counts.previousListings, allow( 10, 5 ) ],
    ]

    const broken = budgets.find( ( [ , count, allowed ] ) => count > allowed )

    return broken ? `${ broken[ 1 ] } ${ broken[ 0 ] }, and this run may change ${ broken[ 2 ] }` : ''
}

export interface TmdbDecision {
    listings: TmdbListing[]
    report: TmdbReport
    refusal: string
    notes: string[]
}

export function decideTmdbListings ( {
    previous,
    fetched,
    lastPullAt,
    corroboratedTitles = [],
    state,
}: {
    previous: TmdbListing[]
    fetched: TmdbListing[]
    lastPullAt: string
    // Titles another source already uses
    corroboratedTitles?: string[]
    state: UpdateState
} ): TmdbDecision {
    const previousByIdentity = new Map( previous.map( listing => [ getIdentity( listing ), listing ] ) )
    const knownTitleKeys = new Set( corroboratedTitles.map( getTitleKey ) )
    const publishedKeys: string[] = []
    const notes: string[] = []
    const listings: TmdbListing[] = []

    // New pages and odd renames wait for a second look, unless another source backs them
    const isConfirmed = ( stateKey: string, title: string, hours: number ) => {
        if ( state.observe( stateKey, title ) >= hours || knownTitleKeys.has( getTitleKey( title ) ) ) {
            publishedKeys.push( stateKey )

            return true
        }

        return false
    }

    for ( const listing of fetched ) {
        const identity = getIdentity( listing )
        const existing = previousByIdentity.get( identity )

        if ( !existing ) {
            if ( isConfirmed( `${ tmdbStateKey }:new:${ identity }`, listing.title, confirmHours ) ) {
                listings.push( listing )
                notes.push( `New: ${ listing.title }.` )
            }
            else {
                notes.push( `Waiting for a second look: ${ listing.title }.` )
            }

            continue
        }

        const kept = { ...listing }

        for ( const field of protectedFields ) {
            if ( !kept[ field ] && existing[ field ] ) {
                kept[ field ] = existing[ field ]
            }
        }

        const isOddRename = existing.title !== listing.title && isSuspiciousTitleChange( existing.title, listing.title )

        if ( isOddRename && !isConfirmed( `${ tmdbStateKey }:title:${ identity }`, listing.title, slowConfirmHours ) ) {
            notes.push( `Keeping "${ existing.title }", which TMDB now calls "${ listing.title }".` )
            kept.title = existing.title
            kept.slug = existing.slug

            if ( kept.name ) {
                kept.name = existing.name
            }
        }

        listings.push( kept )
    }

    // TMDB leaving a title out never drops it. It stays the way it was,
    // unless it just came back as a show instead of a movie, or the other way around.
    const fetchedIdentities = new Set( fetched.map( getIdentity ) )
    const missing = previous.filter( stored => !fetchedIdentities.has( getIdentity( stored ) )
        && !listings.some( listing => listing.id === stored.id && listing.title === stored.title ) )

    const sortedListings = sortListings( [ ...listings, ...missing ] )
    const report = makeTmdbReport( {
        previousListings: previous,
        nextListings: sortedListings,
        missing,
        newlyMissing: missing.filter( listing => state.isNewlyMissing( tmdbStateKey, getIdentity( listing ) ) ).length,
        now: state.now,
    } )
    const refusal = findBrokenBudget( report, getDaysBetween( lastPullAt, state.now.toISOString() ) )

    // A refused pull publishes nothing, so nothing it waited on is done waiting
    state.settle( `${ tmdbStateKey }:`, refusal ? [] : publishedKeys )

    if ( !refusal ) {
        const missingNote = state.noteMissing( tmdbStateKey, new Map( missing.map( listing => [ getIdentity( listing ), listing.title ] ) ) )

        // First, so a long list of notes never hides it
        if ( missingNote ) {
            notes.unshift( missingNote )
        }
    }

    return { listings: sortedListings, report, refusal, notes }
}

export type FileChanges = Map<string, string>

// Works out every file a pull would write, without writing any of them
export async function planTmdbFiles ( { listings, report }: Pick<TmdbDecision, 'listings' | 'report'> ): Promise<FileChanges> {
    const changes: FileChanges = new Map()

    const plan = async ( path: string, content: string ) => {
        const existing = await fs.pathExists( path ) ? await fs.readFile( path, 'utf8' ) : null

        if ( existing !== content ) {
            changes.set( path, content )
        }
    }

    for ( const listing of listings ) {
        const path = `${ markdownStorePath }${ makeListingEndpoint( listing as any ) }.md`

        if ( await fs.pathExists( path ) ) {
            const { existingContent } = getPartsFromMarkdown( await fs.readFile( path, 'utf8' ) )

            // Only the TMDB block is ours to change. Everything above it is edited by hand.
            await plan( path, [
                existingContent.trim(),
                makeTMDbMarkdownSection( listing as any ),
            ].join( '\n' ) )

            continue
        }

        await upsertListingMarkdown( {
            listing,
            tmdb: listing,
            readMarkdownFile: getListingFromFile,
            exists: fs.pathExists,
            writeMarkdownFile: async ( { markdownBody, pageMeta }: any ) => {
                changes.set( path, makeTomlFromListingData( markdownBody, pageMeta ) )
            },
        } )
    }

    await plan( tmdbListingsPath, JSON.stringify( listings, null, '\t' ) )

    // The report describes a change, so it only moves with one
    if ( changes.size > 0 ) {
        await plan( tmdbReportPath, JSON.stringify( report, null, '\t' ) )
    }

    return changes
}

// Writes all files, or none: if the check fails every file goes back to what it was
export async function applyFiles ( changes: FileChanges, check: () => Promise<boolean> | boolean ) {
    const originals = new Map<string, string | null>()

    for ( const path of changes.keys() ) {
        originals.set( path, await fs.pathExists( path ) ? await fs.readFile( path, 'utf8' ) : null )
    }

    let isGood = false

    try {
        for ( const [ path, content ] of changes ) {
            await fs.outputFile( path, content )
        }

        isGood = await check()
    }
    finally {
        if ( !isGood ) {
            for ( const [ path, content ] of originals ) {
                await ( content === null ? fs.remove( path ) : fs.outputFile( path, content ) )
            }
        }
    }

    return isGood
}
