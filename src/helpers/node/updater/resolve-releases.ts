// Turns the accepted release data and the hand-checked corrections into one list of what is
// coming. The README and the website both use this list, so they cannot disagree on a name,
// a season or a date.

import {
    defaultFilters,
    isMarvelStudios,
    matchesFilters,
} from '~/src/helpers/listing-filters.ts'
import {
    ensureMappedListing,
    ensureMappedListings,
    type MappedListing,
} from '~/src/helpers/node/listing.ts'
import {
    canonicalizeTimelineListings,
    isPrimaryTimelineCandidate,
} from '~/src/helpers/node/timeline-matcher.ts'
import {
    checkedInCorrections,
    isCorrectionFor,
    pickDate,
    pickPageDate,
    type PickedDate,
    type ReleaseCorrection,
} from '~/src/helpers/node/updater/corrections.ts'
import {
    findReleaseListing,
    isSeriesListing,
    makeListingFinder,
} from '~/src/helpers/node/updater/find-listing.ts'
import {
    getDoubtSince,
    getReleaseLabel,
    getShownDate,
    groupByTitle,
    isBackedRelease,
    isGoneRelease,
    type McuRelease,
    type McuReleases,
} from '~/src/helpers/node/updater/mcu-releases.ts'
import {
    getDateSortValue,
    getDaysBetween,
    isExactDate,
    isFutureDate,
} from '~/src/helpers/node/updater/release-date.ts'
import {
    makeIdSlug,
    makeReleaseId,
} from '~/src/helpers/node/updater/release-id.ts'
import {
    slowConfirmHours,
    type UpdateState,
} from '~/src/helpers/node/updater/state.ts'
import { getTitleKey } from '~/src/helpers/node/updater/title-key.ts'
import type { Listing } from '~/src/helpers/types.ts'

const siteUrl = 'https://marvelorder.com'

// upcoming: has a day, month or year ahead
// undated: announced, and shown without a date
// shelved: off the schedule. The website keeps the title in its archive.
// released: out
// lapsed: the announced month or year is over and nothing gave a day
export type ReleaseState = 'upcoming' | 'undated' | 'shelved' | 'released' | 'lapsed'

export interface ResolvedRelease {
    // See release-id.ts
    id: string
    title: string
    // "2", or a name: "The Winter Soldier". Left out while a show has only its first season.
    season?: string
    type: 'movie' | 'tv'
    // 2028-07-28, 2028-07, 2028 or empty
    date: string
    state: ReleaseState
    // Marvel Studios, as opposed to films from Sony and others
    mcu: boolean
    // Our own page and where to edit it, when there is one
    url?: string
    editUrl?: string
    // The address on the timeline, for titles that have a fixed one
    slug?: string
    status?: string
    description?: string
    // The page the date comes from
    source: string
    // The day someone read that page, when it is a hand-checked correction
    checked?: string
}

export interface ResolveOptions {
    accepted: McuReleases
    // Our title pages: getAllListings() here, catalogToListings() in the timeline Worker
    listings: Listing[]
    // The day the pages were collected
    listingsDate: string
    today: string
    corrections?: ReleaseCorrection[]
}

export interface ResolvedReleases {
    releases: ResolvedRelease[]
    notes: string[]
}

const untitledPattern = /\buntitled\b/i

const rumorPattern = /^(?:rumou?red|unconfirmed)$/i

// Marvel itself has to talk about a project before we list it without a name
const officialSourcePattern = /^https:\/\/(?:www\.)?(?:marvel\.com|thewaltdisneycompany\.com)\//

// A film that gets its name keeps its date, give or take what TMDB is off by
const renameDays = 3

// Whatever was out this long before the pages were collected is history, and left out
const historyDays = 365

export function getPageId ( page: Pick<Listing, 'id' | 'tags' | 'first_air_date' | 'type'> ) {
    return `${ isSeriesListing( page ) ? 'tv' : 'movie' }/${ page.id }`
}

function getKind ( { type }: McuRelease ) {
    return type === 'series' ? 'tv' : 'movie'
}

// The finder settles for the closest page it has. A page for a show is still not the page of
// a film with the same name. TMDB files some specials under shows, so those may be either.
function isPageOf ( { type }: McuRelease, page: MappedListing ) {
    return type === 'special' || isSeriesListing( page ) === ( type === 'series' )
}

function getState ( date: string, today: string, isArchived = false ): ReleaseState {
    if ( isArchived ) {
        return 'shelved'
    }

    if ( date === '' ) {
        return 'undated'
    }

    if ( isFutureDate( date, today ) ) {
        return 'upcoming'
    }

    return isExactDate( date ) ? 'released' : 'lapsed'
}

// The source's own name wins as soon as it has one, unless someone checked it after that.
// Until then ours fills in. Between spellings of one name, ours reads better:
// "Black Panther 3" over "Black Panther III".
function pickTitle ( { title: sourceTitle, listedSince = '' }: McuRelease, page?: MappedListing | null, correction?: ReleaseCorrection ) {
    const isNamed = !untitledPattern.test( sourceTitle )
    const isUsable = ( title: string ) => !untitledPattern.test( title )
        && ( !isNamed || getTitleKey( title ) === getTitleKey( sourceTitle ) )

    if ( correction?.title && ( isUsable( correction.title ) || correction.checked >= listedSince ) ) {
        return correction.title
    }

    return page && isUsable( page.title ) ? page.title : sourceTitle
}

function pickReleaseDate ( release: McuRelease, correction: ReleaseCorrection | undefined, today: string ): PickedDate {
    if ( isBackedRelease( release, today ) ) {
        return pickDate( release.date, correction, release.datedSince )
    }

    // The source took its date back. Only a check from after that knows better.
    const date = getShownDate( release, today )
    const isNewer = !!correction && ( correction.date === undefined || correction.date === date || correction.checked > getDoubtSince( release ) )

    return isNewer ? pickDate( date, correction ) : { date, isCorrected: false }
}

// Whether a correction still speaks for a title the source has dropped since
function isVouchedFor ( { missingSince = '' }: McuRelease, correction?: ReleaseCorrection ) {
    return correction?.date !== undefined && correction.checked > missingSince
}

function getPageFields ( page?: MappedListing | null ) {
    return page
        ? { url: `${ siteUrl }${ page.endpoint }`, editUrl: page.githubEditUrl }
        : {}
}

// What a correction adds to a release while its date still holds
function getCorrectedFields ( correction: ReleaseCorrection | undefined, isCorrected: boolean ) {
    return {
        ...( correction?.slug ? { slug: correction.slug } : {} ),
        // Without a date of its own it only changes the name or the label
        ...( correction?.date !== undefined && isCorrected ? { source: correction.source, checked: correction.checked } : {} ),
        ...( correction?.status && isCorrected ? { status: correction.status } : {} ),
    }
}

function getDescription ( correction: ReleaseCorrection | undefined, isCorrected: boolean, page?: MappedListing | null ) {
    const description = ( isCorrected && correction?.description ) || page?.description || page?.overview

    return description ? { description } : {}
}

export function sortReleases<T extends { title: string, season?: string, date: string }> ( releases: T[] ) {
    // Undated titles go last
    const getSortValue = ( release: T ) => `${ getDateSortValue( release.date || '9999' ) } ${ getReleaseLabel( release ) }`

    return [ ...releases ].sort( ( releaseA, releaseB ) => getSortValue( releaseA ) < getSortValue( releaseB ) ? -1 : 1 )
}

export function resolveReleases ( {
    accepted,
    listings,
    listingsDate,
    today,
    corrections: allCorrections = checkedInCorrections,
}: ResolveOptions ): ResolvedReleases {
    // A day that is still to come would let a correction beat all news until then.
    // One day of difference is only the time zone.
    const corrections = allCorrections.filter( ( { checked } ) => checked <= today || getDaysBetween( checked, today ) <= 1 )
    const findListing = makeListingFinder( listings )
    const isListed = matchesFilters( defaultFilters )
    const pages = ensureMappedListings( canonicalizeTimelineListings( listings ) )
        .filter( page => isPrimaryTimelineCandidate( page ) && isListed( page ) )
    const sourceTitleKeys = new Set( accepted.releases.flatMap( ( { title, formerly = [] } ) => [ title, ...formerly ] ).map( getTitleKey ) )

    const resolved = new Map<string, ResolvedRelease>()
    const usedCorrections = new Set<ReleaseCorrection>()
    const claimedPages = new Set<string>()

    const notes: string[] = []
    const leftOut = new Map<string, string[]>()

    const leaveOut = ( reason: string, title: string ) => leftOut.set( reason, [ ...( leftOut.get( reason ) || [] ), title ] )
    const isHistory = ( date: string ) => isExactDate( date ) && date < listingsDate && getDaysBetween( date, listingsDate ) > historyDays

    // The same film or show under a new name. Its page still carries the old one.
    const findPageByDate = ( [ release ]: McuRelease[] ) => {
        if ( !isExactDate( release.date ) || release.date <= listingsDate ) {
            return null
        }

        const candidates = pages.filter( page => isMarvelStudios( page )
            && isExactDate( page.dateString )
            && getDaysBetween( page.dateString, release.date ) <= renameDays
            && isPageOf( release, page )
            && !sourceTitleKeys.has( getTitleKey( page.title ) ) )

        return candidates.length === 1 ? candidates[ 0 ] : null
    }

    const findPage = ( releases: McuRelease[] ) => {
        const [ { title } ] = releases
        // The newest name first
        const names = [ title, ...releases.flatMap( ( { formerly = [] } ) => formerly.toReversed() ) ]

        return names
            .map( name => findReleaseListing( findListing, name, releases ) )
            .find( page => page && isPageOf( releases[ 0 ], page ) ) || findPageByDate( releases )
    }

    const findCorrection = ( { title, season }: McuRelease, kind: string, titleId: string, page?: MappedListing | null ) => {
        const id = makeReleaseId( titleId, season )
        const isSameId = ( correction: ReleaseCorrection ) => makeReleaseId( correction.id, correction.season ) === id
            && ( isCorrectionFor( correction, title ) || isCorrectionFor( correction, page?.title ) )
        // It can name a TMDB number that none of our pages has yet
        const isSameName = ( correction: ReleaseCorrection ) => correction.id.startsWith( `${ kind }/` )
            && makeReleaseId( titleId, correction.season ) === id
            && !!correction.title && getTitleKey( correction.title ) === getTitleKey( title )

        return corrections.find( isSameId ) || ( page ? undefined : corrections.find( isSameName ) )
    }

    for ( const sameTitle of groupByTitle( accepted.releases ).values() ) {
        // A film and a show can share a name
        for ( const kind of [ 'movie', 'tv' ] ) {
            const releases = sameTitle.filter( release => getKind( release ) === kind )

            if ( releases.length === 0 ) {
                continue
            }

            const page = findPage( releases )
            const titleKey = getTitleKey( releases[ 0 ].title )

            // Nothing to name it by in an address
            if ( !/[a-z0-9]/.test( titleKey ) ) {
                releases.forEach( release => leaveOut( 'its name has no letter we can use', getReleaseLabel( release ) ) )
                continue
            }

            const titleId = page ? getPageId( page ) : `title/${ titleKey }`

            // Also when nothing below is listed. Our own page may still have an old date.
            claimedPages.add( titleId )

            const listed = releases.filter( ( release ) => {
                const correction = findCorrection( release, kind, titleId, page )
                const isGone = isGoneRelease( release, today ) && !isVouchedFor( release, correction )

                if ( isGone ) {
                    leaveOut( 'the source no longer lists it', getReleaseLabel( release ) )
                }

                // It is about a plan that is off, so it must not bring the title back below
                if ( isGone && correction ) {
                    usedCorrections.add( correction )
                }

                return !isGone
            } )

            for ( const release of listed ) {
                const id = makeReleaseId( titleId, release.season )
                const correction = findCorrection( release, kind, titleId, page )

                if ( correction ) {
                    usedCorrections.add( correction )
                }

                const { date, isCorrected } = pickReleaseDate( release, correction, today )

                if ( isHistory( date ) ) {
                    continue
                }

                const isOnlySeason = listed.length === 1 && release.season === '1'
                const title = pickTitle( release, page, correction )
                const season = isOnlySeason ? undefined : release.season
                const label = getReleaseLabel( { title, season } )
                const isArchived = isCorrected && !!correction?.archived

                if ( correction?.date !== undefined && !isCorrected ) {
                    notes.push( `Outdated correction for ${ label }: it says ${ correction.date || 'no date' }, checked ${ correction.checked }. The source now says ${ date || 'no date' }.` )
                }

                if ( correction?.title && correction.title !== title ) {
                    notes.push( `Outdated correction for ${ label }: it says "${ correction.title }", checked ${ correction.checked }. The source uses this name since ${ release.listedSince }.` )
                }

                if ( season && season !== '1' && makeIdSlug( season ) === '' ) {
                    leaveOut( 'its name has no letter we can use', label )
                    continue
                }

                if ( untitledPattern.test( title ) && !officialSourcePattern.test( correction?.source || '' ) ) {
                    leaveOut( 'it has no name yet', label )
                    continue
                }

                if ( rumorPattern.test( correction?.status || '' ) ) {
                    leaveOut( 'it is only a rumor', label )
                    continue
                }

                // A date the source took back still means the title was announced
                if ( release.date === '' && date === '' && !correction && ( makeReleaseId( titleId, release.season ) !== titleId || !page ) ) {
                    leaveOut( 'it has no date yet', label )
                    continue
                }

                if ( resolved.has( id ) ) {
                    leaveOut( 'another title has the same name', label )
                    continue
                }

                resolved.set( id, {
                    id,
                    title,
                    ...( season ? { season } : {} ),
                    type: page ? ( isSeriesListing( page ) ? 'tv' : 'movie' ) : kind as 'movie' | 'tv',
                    date,
                    state: getState( date, today, isArchived ),
                    mcu: true,
                    ...getPageFields( page ),
                    ...getDescription( correction, isCorrected, page ),
                    source: accepted.source,
                    ...getCorrectedFields( correction, isCorrected ),
                } )
            }
        }
    }

    // Titles only a correction speaks for, like films from Sony and shows from other universes
    for ( const correction of corrections ) {
        if ( usedCorrections.has( correction ) ) {
            continue
        }

        const [ page ] = canonicalizeTimelineListings( listings.filter( listing => getPageId( listing ) === correction.id
            && isCorrectionFor( correction, listing.title ) ) ).map( ensureMappedListing )
        const title = correction.title || page?.title
        const id = makeReleaseId( correction.id, correction.season )

        // Without a name there is nothing to show. A name the source lists is taken care of above.
        if ( !title || resolved.has( id ) || ( !correction.season && sourceTitleKeys.has( getTitleKey( title ) ) ) ) {
            continue
        }

        const { season } = correction
        // The page of a show has the date of its first season
        const pageDate = season ? '' : page?.dateString || ''
        const date = correction.checked >= listingsDate
            ? correction.date ?? pageDate
            : pickPageDate( pageDate, correction )
        const isCorrected = correction.date === undefined || date === correction.date
        const label = getReleaseLabel( { title, season } )

        claimedPages.add( correction.id )

        if ( isHistory( date ) ) {
            continue
        }

        if ( !isCorrected ) {
            notes.push( `Outdated correction for ${ label }: it says ${ correction.date }, checked ${ correction.checked }. TMDB now says ${ date }.` )
        }

        if ( rumorPattern.test( correction.status || '' ) || ( untitledPattern.test( title ) && !officialSourcePattern.test( correction.source ) ) ) {
            leaveOut( 'it is only a rumor or has no name yet', label )
            continue
        }

        const state = getState( date, today, isCorrected && correction.archived )

        if ( state === 'lapsed' ) {
            notes.push( `${ label } was due in ${ date } and nothing has given a day since ${ correction.checked }.` )
        }

        resolved.set( id, {
            id,
            title,
            ...( season ? { season } : {} ),
            type: correction.id.startsWith( 'tv/' ) ? 'tv' : 'movie',
            date,
            state,
            mcu: !!page && isMarvelStudios( page ),
            ...getPageFields( page ),
            ...getDescription( correction, isCorrected, page ),
            source: correction.source,
            ...getCorrectedFields( correction, isCorrected ),
        } )
    }

    // Everything else that was still to come when our pages were collected
    for ( const page of pages ) {
        const id = getPageId( page )
        const date = page.dateString
        const isCandidate = isFutureDate( date, listingsDate )
            && !claimedPages.has( id )
            && !sourceTitleKeys.has( getTitleKey( page.title ) )

        if ( !isCandidate ) {
            continue
        }

        // Marvel Studios dates need a second source, and there is none here
        if ( isMarvelStudios( page ) ) {
            leaveOut( 'only TMDB has a date', `${ page.title } (${ date })` )
            continue
        }

        if ( untitledPattern.test( page.title ) ) {
            leaveOut( 'it has no name yet', page.title )
            continue
        }

        resolved.set( id, {
            id,
            title: page.title,
            type: isSeriesListing( page ) ? 'tv' : 'movie',
            date,
            state: getState( date, today ),
            mcu: false,
            ...getPageFields( page ),
            ...getDescription( undefined, false, page ),
            source: `https://www.themoviedb.org/${ id }`,
        } )
    }

    return {
        releases: sortReleases( Array.from( resolved.values() ) ),
        notes: [
            ...notes,
            ...Array.from( leftOut, ( [ reason, titles ] ) => `Left out, because ${ reason }: ${ titles.join( ', ' ) }.` ),
        ],
    }
}

// What belongs in a list of upcoming titles: a date ahead, or announced without one.
// The states are as old as the list. Whoever keeps a list for longer says what day it is now.
export function getUpcoming<T extends Pick<ResolvedRelease, 'date' | 'state'>> ( releases: T[], today?: string ) {
    return releases.filter( ( { date, state } ) => state === 'undated'
        || ( today && state !== 'shelved' ? isFutureDate( date, today ) : state === 'upcoming' ) )
}

// Losing or moving more upcoming titles than this at once means the new list is wrong, not the plans
export const maximumChangedUpcoming = 1 / 3

type NamedRelease = Pick<ResolvedRelease, 'id' | 'title' | 'season' | 'date' | 'state'>

// What happened to the titles that were ahead in the last list: the ones that are in no state
// at all in the new one, and the ones with another date
export function compareLists ( previous: NamedRelease[], next: NamedRelease[], today: string ) {
    // A title keeps its place when it gets a page, though its id changes.
    const getName = ( { title, season = '' }: NamedRelease ) => `${ title }|${ season }`
    const nextById = new Map( next.map( release => [ release.id, release ] ) )
    const nextByName = new Map( next.map( release => [ getName( release ), release ] ) )
    const ahead = previous.filter( ( { date, state } ) => state !== 'shelved' && ( date === '' || isFutureDate( date, today ) ) )
    const find = ( release: NamedRelease ) => nextById.get( release.id ) || nextByName.get( getName( release ) )

    return {
        ahead,
        lost: ahead.filter( release => !find( release ) ),
        // A day inside the month or year we had is no move
        moved: ahead.filter( ( release ) => {
            const current = find( release )

            return !!current && !current.date.startsWith( release.date )
        } ),
    }
}

const listDoubtKey = 'release-list:doubt'

// A list with something wrong waits, and the last good one stays. When the same thing is still
// wrong after a week, it is how things are, and keeping an old list would be worse.
export function holdsBack ( doubt: string, state: UpdateState ) {
    const isHeld = doubt !== '' && state.observe( listDoubtKey, doubt ) < slowConfirmHours

    // Forgets a doubt that is gone
    state.settle( listDoubtKey )

    return isHeld
}

// Completes "Kept the last list, because ..."
export function describeLosses ( previous: NamedRelease[], next: NamedRelease[], today: string ) {
    const { ahead, lost } = compareLists( previous, next, today )

    return lost.length > ahead.length * maximumChangedUpcoming
        ? `the new one lost ${ lost.length } of ${ ahead.length } upcoming titles: ${ lost.map( getReleaseLabel ).join( ', ' ) }`
        : ''
}
