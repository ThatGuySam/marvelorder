import type { MappedListing } from '~/src/helpers/node/listing.ts'
import { getAuthoritativeReleaseDateOverride } from '~/src/helpers/node/listing-source-overrides.ts'
import {
    defaultFilters,
    isMarvelStudios,
    matchesFilters,
} from '~/src/helpers/listing-filters.ts'
import { ensureMappedListings } from '~/src/helpers/node/listing.ts'
import {
    canonicalizeTimelineListings,
    isPrimaryTimelineCandidate,
} from '~/src/helpers/node/timeline-matcher.ts'
import type { DisneyOrder } from '~/src/helpers/node/updater/disney-order.ts'
import {
    isSeriesListing,
    makeListingFinder,
    type ListingFinder,
} from '~/src/helpers/node/updater/find-listing.ts'
import {
    getReleaseLabel,
    isBackedRelease,
    type McuRelease,
} from '~/src/helpers/node/updater/mcu-releases.ts'
import {
    formatReleaseDate,
    getDateSortValue,
    getDaysBetween,
    isExactDate,
    isFutureDate,
} from '~/src/helpers/node/updater/release-date.ts'
import { getTitleKey } from '~/src/helpers/node/updater/title-key.ts'
import type { Listing, MCUTimelineSheetRecord } from '~/src/helpers/types.ts'

const siteUrl = 'https://marvelorder.com'

const mediaLabels = {
    series: '📺 Series',
    movie: '🎬 Movie',
    short: '▶️ Short',
}

const sheetTypeLabels: Record<string, string> = {
    'MOVIE': '🎬 Marvel Studios',
    'ABC': '⚫️ ABC',
    'FREEFORM': '🔵 Freeform',
    'SONY': '🕷 Sony',
    'DISNEY+ (Netflix)': '🟥 Netflix',
    'DISNEY+': '🏰 Disney+',
    'HULU': '🟩 Hulu',
}

// A new show gets this long to appear in the Disney+ order.
// After that it is one of the shows Disney+ leaves out, like the ones set in other universes.
const unplacedSeriesDays = 120

export interface ListEntry {
    title: string
    listing: MappedListing | null
    // Movie, series, or a studio, already formatted
    label?: string
    date?: string
}

export interface ReadmeList {
    entries: ListEntry[]
    notes: string[]
}

function getSeasonNumber ( { season = '' }: Pick<McuRelease, 'season'> ) {
    return /^\d+$/.test( season ) ? Number( season ) : null
}

function getMediaLabel ( listing: MappedListing | null, releases: McuRelease[] ) {
    if ( listing ) {
        if ( /^marvel one-shot\b/i.test( listing.title ) ) {
            return mediaLabels.short
        }

        return isSeriesListing( listing ) ? mediaLabels.series : mediaLabels.movie
    }

    return releases.some( release => release.type === 'series' ) ? mediaLabels.series : mediaLabels.movie
}

function groupByTitle ( releases: McuRelease[] ) {
    const groups = new Map<string, McuRelease[]>()

    for ( const release of releases ) {
        const key = getTitleKey( release.title )

        groups.set( key, [ ...( groups.get( key ) || [] ), release ] )
    }

    return groups
}

// The page for a title is found by its first release, also when a later season is asked for
function findReleaseListing ( findListing: ListingFinder, title: string, titleReleases: McuRelease[] ) {
    const firstDate = titleReleases
        .map( release => release.date )
        .filter( date => date.length > 0 )
        .sort( ( dateA, dateB ) => getDateSortValue( dateA ) < getDateSortValue( dateB ) ? -1 : 1 )[ 0 ]

    const types = new Set( titleReleases.map( release => release.type ) )

    return findListing( {
        title,
        date: firstDate,
        kind: types.has( 'series' ) ? 'series' : ( types.has( 'film' ) ? 'movie' : undefined ),
    } )
}

export function makeInUniverseList ( order: DisneyOrder, releases: McuRelease[], listings: Listing[], today: string ): ReadmeList {
    const findListing = makeListingFinder( listings )
    const releasesByTitle = groupByTitle( releases )

    const entries = order.entries.map( ( { title, season } ): ListEntry => {
        const titleReleases = releasesByTitle.get( getTitleKey( title ) ) || []
        const releasedSeasons = titleReleases.filter( release => release.season && isExactDate( release.date ) && release.date <= today )

        // Disney+ splits a show with several seasons. Without a season it means a namesake,
        // like the Agent Carter short.
        const isNamesake = !season && releasedSeasons.length > 1
        const listing = isNamesake
            ? findListing( { title, kind: 'movie' } )
            : findReleaseListing( findListing, title, titleReleases )

        return {
            title: getReleaseLabel( {
                title: listing?.title || title,
                season: season ? String( season ) : undefined,
            } ),
            listing,
            label: getMediaLabel( listing, titleReleases ),
        }
    } )

    return {
        entries,
        notes: getMissingPageNotes( entries ),
    }
}

function getMissingPageNotes ( entries: ListEntry[] ) {
    const missing = entries.filter( entry => !entry.listing )

    return missing.length > 0
        ? [ `No page yet for: ${ missing.map( entry => entry.title ).join( ', ' ) }.` ]
        : []
}

// Out already, but Disney+ has not said where it goes. Shown apart instead of guessing a position.
export function makeUnplacedList ( order: DisneyOrder, releases: McuRelease[], listings: Listing[], today: string ): ReadmeList {
    const findListing = makeListingFinder( listings )
    const releasesByTitle = groupByTitle( releases )
    const placedSeasons = new Set( order.entries.map( entry => `${ getTitleKey( entry.title ) }|${ entry.season || 1 }` ) )

    const isPlaced = ( release: McuRelease ) => placedSeasons.has( `${ getTitleKey( release.title ) }|${ getSeasonNumber( release ) || 1 }` )

    const unplaced = releases.filter( ( release ) => {
        if ( !isExactDate( release.date ) || release.date > today || !isBackedRelease( release, today ) || isPlaced( release ) ) {
            return false
        }

        if ( release.type !== 'series' ) {
            return true
        }

        const hasUnplacedEarlierSeason = ( releasesByTitle.get( getTitleKey( release.title ) ) || [] )
            .some( other => other !== release && other.date.length > 0 && other.date < release.date && !isPlaced( other ) )

        return getDaysBetween( release.date, today ) <= unplacedSeriesDays && !hasUnplacedEarlierSeason
    } )

    const entries = unplaced.map( ( release ): ListEntry => {
        const titleReleases = releasesByTitle.get( getTitleKey( release.title ) ) || []
        const listing = findReleaseListing( findListing, release.title, titleReleases )

        return {
            title: getReleaseTitle( release, titleReleases, listing ),
            listing,
            date: release.date,
        }
    } )

    return { entries: sortByDate( entries ), notes: [] }
}

function sortByDate ( entries: ListEntry[] ) {
    return [ ...entries ].sort( ( entryA, entryB ) => {
        const valueA = `${ getDateSortValue( entryA.date || '' ) } ${ entryA.title }`
        const valueB = `${ getDateSortValue( entryB.date || '' ) } ${ entryB.title }`

        return valueA < valueB ? -1 : 1
    } )
}

function getReleaseTitle ( release: McuRelease, titleReleases: McuRelease[], listing: MappedListing | null ) {
    const isOnlySeason = titleReleases.length === 1 && getSeasonNumber( release ) === 1

    return getReleaseLabel( {
        title: listing?.title || release.title,
        season: isOnlySeason ? undefined : release.season,
    } )
}

export function makeUpcomingList ( releases: McuRelease[], listings: Listing[], today: string ): ReadmeList {
    const findListing = makeListingFinder( listings )
    const releasesByTitle = groupByTitle( releases )
    const entries: ListEntry[] = []
    const coveredListingIds = new Set<number>()

    // The MCU comes from the release tables, which know about new seasons too
    for ( const release of releases ) {
        const titleReleases = releasesByTitle.get( getTitleKey( release.title ) ) || []
        const listing = findReleaseListing( findListing, release.title, titleReleases )

        // Also when the tables no longer back a date. Our own page may still have the old one.
        if ( listing ) {
            coveredListingIds.add( listing.id )
        }

        if ( !isFutureDate( release.date, today ) || !isBackedRelease( release, today ) ) {
            continue
        }

        entries.push( {
            title: getReleaseTitle( release, titleReleases, listing ),
            listing,
            date: release.date,
        } )
    }

    // Everything else, like Sony's films, comes from our own pages
    const isListed = matchesFilters( defaultFilters )
    const unconfirmed: string[] = []

    for ( const listing of ensureMappedListings( canonicalizeTimelineListings( listings ) ) ) {
        const isCandidate = isFutureDate( listing.dateString, today )
            && !coveredListingIds.has( listing.id )
            && !releasesByTitle.has( getTitleKey( listing.title ) )
            && isPrimaryTimelineCandidate( listing )
            && isListed( listing )

        if ( !isCandidate ) {
            continue
        }

        // Marvel Studios dates need a second source: the release tables or a sourced override
        if ( isMarvelStudios( listing ) && !getAuthoritativeReleaseDateOverride( listing ) ) {
            unconfirmed.push( `${ listing.title } (${ listing.dateString })` )
            continue
        }

        entries.push( {
            title: listing.title,
            listing,
            date: listing.dateString,
        } )
    }

    return {
        entries: sortByDate( entries ),
        notes: [
            ...getMissingPageNotes( entries ),
            ...( unconfirmed.length > 0 ? [ `Left out, because only TMDB has a date: ${ unconfirmed.join( ', ' ) }.` ] : [] ),
        ],
    }
}

// The sheet is archived, so this reads the copy in the repo and never the network
export function makeViewingOrderList ( records: MCUTimelineSheetRecord[], listings: Listing[] ): ReadmeList {
    const findListing = makeListingFinder( listings )
    const entries = new Map<number, ListEntry>()
    const seenSeries = new Set<string>()

    for ( const record of records ) {
        const [ title ] = record.TITLE.split( / Season | Episode \d/ )
        const isSeries = title !== record.TITLE

        // A show appears once, where its first episode is
        if ( isSeries && seenSeries.has( title ) ) {
            continue
        }

        if ( isSeries ) {
            seenSeries.add( title )
        }

        const listing = findListing( {
            title,
            date: String( record.RELEASE_DATE ).slice( 0, 10 ),
            kind: isSeries ? 'series' : 'movie',
        } )

        if ( !listing || entries.has( listing.id ) ) {
            continue
        }

        entries.set( listing.id, {
            title: listing.title,
            listing,
            label: sheetTypeLabels[ String( record.TYPE ) ] || getMediaLabel( listing, [] ),
        } )
    }

    return { entries: Array.from( entries.values() ), notes: [] }
}

function makeTitleLink ( { title, listing }: ListEntry ) {
    const safeTitle = title.replace( /[[\]<>`|\\]/g, '\\$&' )

    return listing ? `[${ safeTitle }](${ siteUrl }${ listing.endpoint })` : safeTitle
}

function makeLine ( parts: Array<string | undefined | false> ) {
    return `- ${ parts.filter( Boolean ).join( ' - ' ) }`
}

function getEditLink ( { listing }: ListEntry ) {
    return !!listing && `[Edit](${ listing.githubEditUrl })`
}

export function makeNumberedMarkdown ( entries: ListEntry[] ) {
    return entries
        .map( ( entry, index ) => makeLine( [ `<kbd>${ index + 1 }</kbd>`, makeTitleLink( entry ), entry.label, getEditLink( entry ) ] ) )
        .join( '\n' )
}

export function makeUnplacedMarkdown ( entries: ListEntry[] ) {
    if ( entries.length === 0 ) {
        return ''
    }

    return `Released, but Disney+ has not placed them yet:\n\n${ makeDatedMarkdown( entries ) }`
}

export function makeDatedMarkdown ( entries: ListEntry[] ) {
    return entries
        .map( entry => makeLine( [ formatReleaseDate( entry.date || '' ), makeTitleLink( entry ), getEditLink( entry ) ] ) )
        .join( '\n' )
}
