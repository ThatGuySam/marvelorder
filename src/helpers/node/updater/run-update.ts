import fs from 'fs-extra'

import { storePath } from '~/src/config.ts'
import snapshot from '~/preview/snapshot.json' with { type: 'json' }
import { getAllListings } from '~/src/helpers/node/listing-files.ts'
import { replaceReadmeList } from '~/src/helpers/node/readme.ts'
import {
    collectDisneyOrder,
    collectMcuReleases,
    runSource,
    type SourceReport,
} from '~/src/helpers/node/updater/collect-source.ts'
import {
    disneyOrderPath,
    mcuReleasesPath,
    readDisneyOrder,
    readMcuReleases,
    readReleases,
    readUpdateState,
    releasesPath,
    updateStatePath,
    writeFileIfChanged,
    writeJsonIfChanged,
} from '~/src/helpers/node/updater/data-files.ts'
import {
    disneyOrderStateKey,
    type DisneyOrder,
} from '~/src/helpers/node/updater/disney-order.ts'
import type { FetchLike } from '~/src/helpers/node/updater/fetch-source.ts'
import { makePageFinder } from '~/src/helpers/node/updater/find-listing.ts'
import {
    mcuReleasesStateKey,
    type McuReleases,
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
    collectReleaseFeed,
    getOldestCheck,
    isSameData,
} from '~/src/helpers/node/updater/release-feed.ts'
import type { ReleaseFeed } from '~/src/helpers/node/updater/release-record.ts'
import {
    findLostReleases,
    maximumLostShare,
    resolveReleases,
} from '~/src/helpers/node/updater/resolve-releases.ts'
import type { UpdateState } from '~/src/helpers/node/updater/state.ts'
import {
    makeStoredReleases,
    type StoredRelease,
} from '~/src/helpers/node/updater/stored-releases.ts'
import {
    applyFiles,
    decideTmdbListings,
    fetchTmdbListings,
    planTmdbFiles,
    tmdbListingsPath,
    tmdbReportPath,
    tmdbStateKey,
} from '~/src/helpers/node/updater/tmdb.ts'
import type { Listing } from '~/src/helpers/types.ts'

const readmePath = './README.md'

export interface UpdateReport {
    ranAt: string
    // Where the releases came from, and when that place last checked them
    releaseData: {
        from: 'marvelorder.com' | 'Wikipedia' | 'this repository'
        checkedAt: string
    }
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
    // Another address for the website's data, to rehearse with
    feedUrl?: string
    tmdbApiKey?: string
    tmdbMinIntervalMs?: number
    // Whether the site still works with the TMDB data that was just written
    checkSite?: () => Promise<boolean> | boolean
}

// The release data comes from the website, so the README says what the website says. When the
// website cannot give it, this reads Wikipedia with the same rules, starting from the data we have.
export async function runUpdate ( {
    now = new Date(),
    fetcher,
    feedUrl,
    tmdbApiKey = '',
    tmdbMinIntervalMs,
    checkSite = () => true,
}: UpdateOptions = {} ): Promise<UpdateReport> {
    const state = await readUpdateState( now )
    const changedFiles: string[] = []
    const stored = {
        mcuReleases: await readMcuReleases(),
        disneyOrder: await readDisneyOrder(),
        releases: await readReleases(),
    }

    const published = await collectReleaseFeed( { stored, state, fetcher, feedUrl } )
    const { feed } = published

    const releases = feed
        ? await storePublished( mcuReleasesPath, stored.mcuReleases, feed.accepted.mcuReleases, changedFiles )
        : await collectMcuReleases( {
            previous: stored.mcuReleases,
            state,
            fetcher,
            save: data => writeJson( mcuReleasesPath, data, changedFiles ),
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

    const order = feed
        ? await storePublished( disneyOrderPath, stored.disneyOrder, feed.accepted.disneyOrder, changedFiles )
        : await collectDisneyOrder( {
            previous: stored.disneyOrder,
            state,
            fetcher,
            findPage: makePageFinder( listings ),
            save: data => writeJson( disneyOrderPath, data, changedFiles ),
        } )

    if ( feed ) {
        // Nobody asked Wikipedia, so nothing about it is waiting or failing
        forgetSource( state, mcuReleasesStateKey )
        forgetSource( state, disneyOrderStateKey )
    }

    const upcoming = await updateReleases( {
        stored: stored.releases,
        resolved: feed || ( releases.data && resolveReleases( {
            accepted: releases.data,
            listings,
            listingsDate: snapshot.date,
            today: state.today,
        } ) ),
        listings,
        today: state.today,
        changedFiles,
    } )

    const lists = await updateReadme( {
        listings,
        order: order.data,
        releases: releases.data,
        upcoming,
        today: state.today,
        changedFiles,
    } )

    await writeJson( updateStatePath, state, changedFiles )

    const collected = [ order, releases ].flatMap( ( { report } ) => report ? [ report ] : [] )

    if ( feed && [ mcuReleasesPath, disneyOrderPath, releasesPath ].some( path => changedFiles.includes( path ) ) ) {
        published.report.status = 'updated'
    }

    return {
        ranAt: now.toISOString(),
        releaseData: getReleaseData( { feed, collected, acceptedAt: releases.data?.acceptedAt || '', now } ),
        sources: [ published.report, ...collected, tmdb ],
        lists,
        changedFiles: changedFiles.sort(),
    }
}

async function writeJson ( path: string, data: unknown, changedFiles: string[] ) {
    if ( await writeJsonIfChanged( path, data ) ) {
        changedFiles.push( path )
    }
}

// The same data accepted on another day is no news. Keeping our copy avoids a commit for it.
async function storePublished<Data extends McuReleases | DisneyOrder> ( path: string, previous: Data | null, next: Data, changedFiles: string[] ) {
    if ( previous && isSameData( previous, next ) ) {
        return { data: previous, report: null }
    }

    await writeJson( path, next, changedFiles )

    return { data: next, report: null }
}

function forgetSource ( state: UpdateState, key: string ) {
    state.markWorking( key )
    state.settle( key )
    state.settle( `missing:${ key }:` )
}

function getReleaseData ( { feed, collected, acceptedAt, now }: {
    feed: ReleaseFeed | null
    collected: SourceReport[]
    acceptedAt: string
    now: Date
} ): UpdateReport[ 'releaseData' ] {
    if ( feed ) {
        return { from: 'marvelorder.com', checkedAt: getOldestCheck( feed ) }
    }

    return collected.some( report => report.status !== 'refused' )
        ? { from: 'Wikipedia', checkedAt: now.toISOString() }
        : { from: 'this repository', checkedAt: acceptedAt }
}

async function updateReleases ( { stored, resolved, listings, today, changedFiles }: {
    stored: StoredRelease[]
    resolved: Pick<ReleaseFeed, 'releases' | 'notes'> | null
    listings: Listing[]
    today: string
    changedFiles: string[]
} ) {
    if ( !resolved ) {
        return { releases: stored, notes: [], keptBecause: '' }
    }

    const { ahead, lost } = findLostReleases( stored, resolved.releases, today )

    if ( lost.length > ahead.length * maximumLostShare ) {
        return { releases: stored, notes: resolved.notes, keptBecause: `the new list lost ${ lost.length } of ${ ahead.length } titles` }
    }

    const next = makeStoredReleases( resolved.releases, listings )

    await writeJson( releasesPath, next, changedFiles )

    return { releases: next.releases, notes: resolved.notes, keptBecause: '' }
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

async function updateReadme ( { listings, order, releases, upcoming, today, changedFiles }: {
    listings: Listing[]
    order: DisneyOrder | null
    releases: McuReleases | null
    upcoming: Awaited<ReturnType<typeof updateReleases>>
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

    if ( upcoming.releases.length > 0 ) {
        replace( 'Upcoming', 'upcoming-list', 0, () => {
            const { entries, notes } = makeUpcomingList( upcoming.releases, today )

            return { markdown: makeDatedMarkdown( entries ), titles: entries.length, notes: [ ...upcoming.notes, ...notes ] }
        } )

        if ( upcoming.keptBecause ) {
            reports[ reports.length - 1 ].keptBecause = upcoming.keptBecause
        }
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
