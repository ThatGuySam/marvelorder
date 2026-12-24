// Reads what the updater Worker published (release-record.ts). It is the data the website shows,
// so with it the README and the website cannot disagree.
//
// It is checked here once more, because a mistake there must not spread to this repository.
// When it is missing, broken, old or doubtful, the caller reads Wikipedia itself.

import type { SourceReport } from '~/src/helpers/node/updater/collect-source.ts'
import {
    compareOrders,
    getOrderEntryLabel,
    type DisneyOrder,
} from '~/src/helpers/node/updater/disney-order.ts'
import {
    fetchJson,
    type FetchLike,
} from '~/src/helpers/node/updater/fetch-source.ts'
import {
    getReleaseKey,
    getReleaseLabel,
    isSettledRelease,
    maximumChangedShare,
    maximumMissingShare,
    type McuReleases,
} from '~/src/helpers/node/updater/mcu-releases.ts'
import {
    parseFeed,
    type ReleaseFeed,
} from '~/src/helpers/node/updater/release-record.ts'
import {
    compareLists,
    maximumChangedUpcoming,
} from '~/src/helpers/node/updater/resolve-releases.ts'
import {
    slowConfirmHours,
    type UpdateState,
} from '~/src/helpers/node/updater/state.ts'
import {
    siteUrl,
    type StoredRelease,
} from '~/src/helpers/node/updater/stored-releases.ts'

export const releaseFeedUrl = `${ siteUrl }/timeline/releases.json`

export const releaseFeedKey = 'release-feed'

const releaseFeedName = 'Release data (marvelorder.com)'

const hourMs = 60 * 60 * 1000

// The Worker confirms its data at least every 18 hours. After two days something is wrong.
export const maximumFeedAgeHours = 48

// How long our copy may stay ahead of the website. The Worker needs a day to accept a change
// that we already have, or a week for a big one. After that the website is right.
const behindHours = slowConfirmHours + 24

// More titles than this with a new date long after they came out is a mistake
const maximumMovedReleases = 3

// What this repository has now. Nothing at all on the very first run.
export interface StoredData {
    mcuReleases: McuReleases | null
    disneyOrder: DisneyOrder | null
    releases: StoredRelease[]
}

// Both sides take over the same news, though not always on the same day
const ownDays = new Set( [ 'acceptedAt', 'listedSince', 'datedSince' ] )

export function isSameData ( dataA: McuReleases | DisneyOrder | null, dataB: McuReleases | DisneyOrder | null ) {
    const getContent = ( data: McuReleases | DisneyOrder | null ) => JSON.stringify( data, ( key, value ) => ownDays.has( key ) ? undefined : value )

    return getContent( dataA ) === getContent( dataB )
}

// The oldest of all checks: one source that has been failing for days makes the data old,
// also while the Worker itself keeps running.
export function getOldestCheck ( { checkedAt, sources }: ReleaseFeed ) {
    return [ checkedAt, ...sources.map( source => source.checkedAt ) ].sort()[ 0 ]
}

function checkAge ( feed: ReleaseFeed, now: Date ) {
    const isTooOld = ( checkedAt: string ) => Number( now ) - Date.parse( checkedAt ) > maximumFeedAgeHours * hourMs
    const oldSource = feed.sources.find( source => isTooOld( source.checkedAt ) )

    if ( isTooOld( feed.checkedAt ) ) {
        throw new Error( `its last check was on ${ feed.checkedAt.slice( 0, 10 ) }` )
    }

    if ( oldSource ) {
        throw new Error( `it could not read "${ oldSource.name }" since ${ oldSource.failingSince || oldSource.checkedAt.slice( 0, 10 ) }` )
    }

    if ( Date.parse( feed.checkedAt ) - Number( now ) > hourMs ) {
        throw new Error( 'its last check is in the future' )
    }
}

function compareReleases ( previous: McuReleases, next: McuReleases ) {
    const previousByKey = new Map( previous.releases.map( release => [ getReleaseKey( release ), release ] ) )
    const nextKeys = new Set( next.releases.map( getReleaseKey ) )

    return {
        missing: previous.releases.filter( release => !nextKeys.has( getReleaseKey( release ) ) ),
        added: next.releases.filter( release => !previousByKey.has( getReleaseKey( release ) ) ),
        moved: next.releases.flatMap( ( release ) => {
            const existing = previousByKey.get( getReleaseKey( release ) )

            return existing && existing.date !== release.date ? [ { existing, release } ] : []
        } ),
    }
}

// The same limits that Wikipedia has to keep
function checkChanges ( stored: StoredData, feed: ReleaseFeed, today: string ) {
    if ( stored.mcuReleases ) {
        const total = stored.mcuReleases.releases.length
        const { missing, added, moved } = compareReleases( stored.mcuReleases, feed.accepted.mcuReleases )
        const settled = moved.filter( ( { existing } ) => isSettledRelease( existing, today ) )

        if ( missing.length > total * maximumMissingShare ) {
            throw new Error( `it lost ${ missing.length } of ${ total } releases` )
        }

        if ( added.length + moved.length > total * maximumChangedShare ) {
            throw new Error( `it changed ${ added.length + moved.length } of ${ total } releases at once` )
        }

        if ( settled.length > maximumMovedReleases ) {
            throw new Error( `it moved ${ settled.length } titles that came out long ago` )
        }
    }

    if ( stored.disneyOrder ) {
        const total = stored.disneyOrder.entries.length
        const { removed } = compareOrders( stored.disneyOrder.entries, feed.accepted.disneyOrder.entries )

        if ( removed.length > total * maximumMissingShare ) {
            throw new Error( `it lost ${ removed.length } of ${ total } titles in the Disney+ order` )
        }
    }

    // Once we have read the same news on Wikipedia ourselves, neither of these is true any more
    const { ahead, lost, moved } = compareLists( stored.releases, feed.releases, today )

    if ( lost.length > ahead.length * maximumChangedUpcoming ) {
        throw new Error( `it lost ${ lost.length } of ${ ahead.length } upcoming titles` )
    }

    if ( moved.length > ahead.length * maximumChangedUpcoming ) {
        throw new Error( `it moved ${ moved.length } of ${ ahead.length } upcoming titles at once` )
    }
}

// Our copy only gets ahead when this repository read Wikipedia itself while the website could not
function findOlderPart ( stored: StoredData, { accepted }: ReleaseFeed ) {
    const pairs = [ [ stored.mcuReleases, accepted.mcuReleases ], [ stored.disneyOrder, accepted.disneyOrder ] ] as const

    return pairs.find( ( [ ours, theirs ] ) => !!ours && ours.acceptedAt > theirs.acceptedAt && !isSameData( ours, theirs ) )
}

function describeChanges ( stored: StoredData, { accepted }: ReleaseFeed ) {
    const notes: string[] = []

    if ( stored.mcuReleases ) {
        const { missing, added, moved } = compareReleases( stored.mcuReleases, accepted.mcuReleases )

        notes.push( ...added.map( release => `New: ${ getReleaseLabel( release ) } (${ release.date || 'no date' }).` ) )
        notes.push( ...moved.map( ( { existing, release } ) => `${ getReleaseLabel( release ) }: ${ existing.date || 'no date' } to ${ release.date || 'no date' }.` ) )
        notes.push( ...missing.map( release => `Gone: ${ getReleaseLabel( release ) }.` ) )
    }

    if ( stored.disneyOrder ) {
        const { added, removed, moved } = compareOrders( stored.disneyOrder.entries, accepted.disneyOrder.entries )

        notes.push( ...added.map( entry => `Placed by Disney+: ${ getOrderEntryLabel( entry ) }.` ) )
        notes.push( ...removed.map( entry => `No longer in the Disney+ order: ${ getOrderEntryLabel( entry ) }.` ) )
        notes.push( ...( moved > 0 ? [ `Moved in the Disney+ order: ${ moved }.` ] : [] ) )
    }

    return notes
}

// Returns no feed when it should not be used. Changes the state in place, like the other sources.
export async function collectReleaseFeed ( { stored, state, fetcher, feedUrl = releaseFeedUrl }: {
    stored: StoredData
    state: UpdateState
    fetcher?: FetchLike
    feedUrl?: string
} ): Promise<{ feed: ReleaseFeed | null, report: SourceReport }> {
    const behindKey = `${ releaseFeedKey }:behind`
    let feed: ReleaseFeed

    try {
        feed = parseFeed( await fetchJson( feedUrl, { label: 'marvelorder.com', fetcher } ) )
        checkAge( feed, state.now )
        checkChanges( stored, feed, state.today )
    }
    catch ( error ) {
        // Whatever it said before, it starts over once it works again
        state.settle( `${ releaseFeedKey }:` )

        return {
            feed: null,
            report: {
                name: releaseFeedName,
                status: 'unused',
                notes: [ `Read Wikipedia directly instead: ${ ( error as Error ).message }.` ],
                failingSince: state.markFailing( releaseFeedKey ),
            },
        }
    }

    state.markWorking( releaseFeedKey )

    const olderPart = findOlderPart( stored, feed )

    // Going back to older data only to get the newer data again tomorrow would help no one
    if ( olderPart && state.observe( behindKey, 'behind' ) < behindHours ) {
        const [ ours, theirs ] = olderPart

        return {
            feed: null,
            report: {
                name: releaseFeedName,
                status: 'unused',
                notes: [ `Read Wikipedia directly instead: the website still has data from ${ theirs.acceptedAt }, and ours is from ${ ours?.acceptedAt }. The website wins if it stays that way for ${ behindHours / 24 } days.` ],
            },
        }
    }

    state.settle( `${ releaseFeedKey }:`, [ behindKey ] )

    return {
        feed,
        report: {
            name: releaseFeedName,
            status: 'unchanged',
            notes: [
                ...describeChanges( stored, feed ),
                ...feed.sources
                    .filter( source => source.failingSince )
                    .map( source => `The website could not read "${ source.name }" since ${ source.failingSince }: ${ source.problem }` ),
            ],
            dataFrom: feed.accepted.mcuReleases.acceptedAt,
        },
    }
}
