import fs from 'fs-extra'

import { storePath } from '~/src/config.ts'
import { getAllListings } from '~/src/helpers/node/listing-files.ts'
import { replaceReadmeList } from '~/src/helpers/node/readme.ts'
import {
    decideDisneyOrder,
    disneyOrderPage,
    disneyOrderPath,
    disneyOrderStateKey,
    parseDisneyOrder,
    readDisneyOrder,
    type SourceDecision,
} from '~/src/helpers/node/updater/disney-order.ts'
import {
    fetchWikipediaHtml,
    type FetchLike,
} from '~/src/helpers/node/updater/fetch-source.ts'
import { makePageFinder } from '~/src/helpers/node/updater/find-listing.ts'
import {
    decideMcuReleases,
    mcuReleasesPage,
    mcuReleasesPath,
    mcuReleasesStateKey,
    parseMcuReleases,
    readMcuReleases,
} from '~/src/helpers/node/updater/mcu-releases.ts'
import {
    makeDatedMarkdown,
    makeInUniverseList,
    makeNumberedMarkdown,
    makeUnplacedList,
    makeUnplacedMarkdown,
    makeUpcomingList,
    makeViewingOrderList,
} from '~/src/helpers/node/updater/readme-lists.ts'
import {
    readUpdateState,
    updateStatePath,
    writeFileIfChanged,
    writeJsonIfChanged,
    type UpdateState,
} from '~/src/helpers/node/updater/state.ts'
import {
    applyFiles,
    decideTmdbListings,
    fetchTmdbListings,
    planTmdbFiles,
    tmdbListingsPath,
    tmdbReportPath,
    tmdbStateKey,
} from '~/src/helpers/node/updater/tmdb.ts'

const readmePath = './README.md'

export interface SourceReport {
    name: string
    // refused: the source failed or looked wrong, so the data we had was kept
    status: 'updated' | 'unchanged' | 'waiting' | 'refused' | 'skipped'
    notes: string[]
    // Date of the data now in use
    dataFrom?: string
    failingSince?: string
}

export interface UpdateReport {
    ranAt: string
    sources: SourceReport[]
    lists: Array<{
        name: string
        titles: number
        notes: string[]
        keptBecause?: string
    }>
    changedFiles: string[]
}

export interface UpdateOptions {
    now?: Date
    fetcher?: FetchLike
    tmdbApiKey?: string
    tmdbMinIntervalMs?: number
    // Whether the site still works with the TMDB data that was just written
    checkSite?: () => Promise<boolean> | boolean
}

// Runs one source on its own. Whatever goes wrong in it ends here,
// with the last good data still in place.
async function runSource ( { key, name, state, run }: {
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

async function runWikipediaSource<Parsed, Data extends { acceptedAt: string }> ( {
    key,
    name,
    page,
    path,
    previous,
    parse,
    decide,
    state,
    fetcher,
}: {
    key: string
    name: string
    page: string
    path: string
    previous: Data | null
    parse: ( html: string ) => Parsed
    decide: ( previous: Data | null, parsed: Parsed, state: UpdateState ) => SourceDecision<Data>
    state: UpdateState
    fetcher?: FetchLike
} ) {
    let data = previous

    const report = await runSource( {
        key,
        name,
        state,
        run: async () => {
            const decision = decide( previous, parse( await fetchWikipediaHtml( page, fetcher ) ), state )

            if ( decision.status === 'updated' ) {
                await writeJsonIfChanged( path, decision.data )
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

export async function runUpdate ( {
    now = new Date(),
    fetcher,
    tmdbApiKey = '',
    tmdbMinIntervalMs,
    checkSite = () => true,
}: UpdateOptions = {} ): Promise<UpdateReport> {
    const state = await readUpdateState( now )
    const changedFiles: string[] = []

    const previousOrder = await readDisneyOrder()
    const previousReleases = await readMcuReleases()

    const releases = await runWikipediaSource( {
        key: mcuReleasesStateKey,
        name: 'MCU release dates (Wikipedia)',
        page: mcuReleasesPage,
        path: mcuReleasesPath,
        previous: previousReleases,
        parse: html => parseMcuReleases( html ),
        decide: decideMcuReleases,
        state,
        fetcher,
    } )

    const tmdb = await runTmdbSource( {
        apiKey: tmdbApiKey,
        minIntervalMs: tmdbMinIntervalMs,
        corroboratedTitles: ( releases.data?.releases || [] ).map( release => release.title ),
        checkSite,
        state,
        fetcher,
        changedFiles,
    } )

    // Read after TMDB, which can add pages
    const listings = await getAllListings()

    const order = await runWikipediaSource( {
        key: disneyOrderStateKey,
        name: 'Disney+ order (Wikipedia)',
        page: disneyOrderPage,
        path: disneyOrderPath,
        previous: previousOrder,
        parse: html => parseDisneyOrder( html, previousOrder?.entries ),
        decide: ( previous, entries, orderState ) => decideDisneyOrder( previous, entries, orderState, makePageFinder( listings ) ),
        state,
        fetcher,
    } )

    const lists = await updateReadme( {
        listings,
        order: order.data,
        releases: releases.data,
        today: state.today,
        changedFiles,
    } )

    for ( const [ source, path ] of [ [ order, disneyOrderPath ], [ releases, mcuReleasesPath ] ] as const ) {
        if ( source.report.status === 'updated' ) {
            changedFiles.push( path )
        }
    }

    if ( await writeJsonIfChanged( updateStatePath, state ) ) {
        changedFiles.push( updateStatePath )
    }

    return {
        ranAt: now.toISOString(),
        sources: [ order.report, releases.report, tmdb ],
        lists,
        changedFiles: changedFiles.sort(),
    }
}

async function runTmdbSource ( { apiKey, minIntervalMs, corroboratedTitles, checkSite, state, fetcher, changedFiles }: {
    apiKey: string
    minIntervalMs?: number
    corroboratedTitles: string[]
    checkSite: () => Promise<boolean> | boolean
    state: UpdateState
    fetcher?: FetchLike
    changedFiles: string[]
} ): Promise<SourceReport> {
    const lastPullAt = String( ( await fs.readJson( tmdbReportPath ) ).generatedAt )

    const report = await runSource( {
        key: tmdbStateKey,
        name: 'Title details (TMDB)',
        state,
        run: async () => {
            if ( !apiKey ) {
                return {
                    status: 'skipped',
                    notes: [ 'No TMDB_API_KEY, so titles, posters and descriptions stay as they are.' ],
                }
            }

            const decision = decideTmdbListings( {
                previous: await fs.readJson( tmdbListingsPath ),
                fetched: await fetchTmdbListings( { apiKey, fetcher, minIntervalMs } ),
                lastPullAt,
                corroboratedTitles,
                state,
            } )

            if ( decision.refusal ) {
                return {
                    status: 'refused',
                    notes: [ `Kept what we had: ${ decision.refusal }.` ],
                }
            }

            const changes = await planTmdbFiles( decision )

            if ( changes.size === 0 ) {
                return {
                    status: state.waitingCount( `${ tmdbStateKey }:` ) > 0 ? 'waiting' : 'unchanged',
                    notes: decision.notes,
                }
            }

            if ( !await applyFiles( changes, checkSite ) ) {
                return {
                    status: 'refused',
                    notes: [ 'Kept what we had: the site tests failed with the new data.' ],
                }
            }

            changedFiles.push( ...changes.keys() )

            return { status: 'updated', notes: decision.notes }
        },
    } )

    return {
        ...report,
        dataFrom: ( report.status === 'updated' ? state.today : lastPullAt ).slice( 0, 10 ),
    }
}

async function updateReadme ( { listings, order, releases, today, changedFiles }: {
    listings: Awaited<ReturnType<typeof getAllListings>>
    order: Awaited<ReturnType<typeof readDisneyOrder>>
    releases: Awaited<ReturnType<typeof readMcuReleases>>
    today: string
    changedFiles: string[]
} ) {
    const sheet = await fs.readJson( `${ storePath }/mcu-timeline-sheet.json` )
    const reports: UpdateReport[ 'lists' ] = []

    let readme = await fs.readFile( readmePath, 'utf8' )

    const replace = ( name: string, markerString: string, minimumShare: number, makeList: () => { markdown: string, titles: number, notes: string[] } ) => {
        const { markdown, titles, notes } = makeList()
        const result = replaceReadmeList( { readme, markerString, list: markdown, minimumShare } )

        readme = result.readme
        reports.push( {
            name,
            titles,
            notes,
            ...( result.refusal ? { keptBecause: result.refusal } : {} ),
        } )
    }

    // Without release dates we cannot tell what is new, so both lists stay as they are
    if ( order && releases ) {
        replace( 'In-universe order', 'in-universe-list', 0.9, () => {
            const placed = makeInUniverseList( order, releases.releases, listings, today )
            const unplaced = makeUnplacedList( order, releases.releases, listings, today )

            return {
                markdown: [
                    makeNumberedMarkdown( placed.entries ),
                    makeUnplacedMarkdown( unplaced.entries ),
                ].filter( Boolean ).join( '\n\n' ),
                titles: placed.entries.length,
                notes: [
                    ...placed.notes,
                    ...( unplaced.entries.length > 0 ? [ `Released but not placed yet: ${ unplaced.entries.map( entry => entry.title ).join( ', ' ) }.` ] : [] ),
                ],
            }
        } )
    }

    if ( releases ) {
        replace( 'Upcoming', 'upcoming-list', 0, () => {
            const { entries, notes } = makeUpcomingList( releases.releases, listings, today )

            return { markdown: makeDatedMarkdown( entries ), titles: entries.length, notes }
        } )
    }

    replace( 'Viewing order', 'viewing-order-list', 0.9, () => {
        const { entries, notes } = makeViewingOrderList( sheet.records, listings )

        return { markdown: makeNumberedMarkdown( entries ), titles: entries.length, notes }
    } )

    if ( await writeFileIfChanged( readmePath, readme ) ) {
        changedFiles.push( readmePath )
    }

    return reports
}
