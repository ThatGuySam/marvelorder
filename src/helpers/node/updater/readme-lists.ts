import type { MappedListing } from '~/src/helpers/node/listing.ts'
import type { DisneyOrder } from '~/src/helpers/node/updater/disney-order.ts'
import {
    findReleaseListing,
    isSeriesListing,
    makeListingFinder,
} from '~/src/helpers/node/updater/find-listing.ts'
import {
    getReleaseLabel,
    groupByTitle,
    isBackedRelease,
    type McuRelease,
} from '~/src/helpers/node/updater/mcu-releases.ts'
import {
    formatReleaseDate,
    getDateSortValue,
    getDaysBetween,
    isExactDate,
} from '~/src/helpers/node/updater/release-date.ts'
import {
    getUpcoming,
    sortReleases,
} from '~/src/helpers/node/updater/resolve-releases.ts'
import {
    getReleaseUrl,
    siteUrl,
    type StoredRelease,
} from '~/src/helpers/node/updater/stored-releases.ts'
import { getSeasonLabel } from '~/src/helpers/node/updater/timeline-catalog.ts'
import { getTitleKey } from '~/src/helpers/node/updater/title-key.ts'
import type { Listing, MCUTimelineSheetRecord } from '~/src/helpers/types.ts'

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

// For titles Marvel announced without a date
export const noDateLabel = 'No date yet'

export interface ListEntry {
    title: string
    // "Season 2", for a show with several
    season?: string
    listing: MappedListing | null
    // For releases, which know their own page
    url?: string
    editUrl?: string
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
            ...( season ? { season: getSeasonLabel( String( season ) ), date: titleReleases.find( release => getSeasonNumber( release ) === season )?.date } : {} ),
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

        const season = getReleaseSeason( release, titleReleases )

        return {
            title: getReleaseLabel( { title: listing?.title || release.title, season } ),
            ...( season ? { season: getSeasonLabel( season ) } : {} ),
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

// A show with one season so far goes by its name alone
function getReleaseSeason ( release: McuRelease, titleReleases: McuRelease[] ) {
    return titleReleases.length === 1 && getSeasonNumber( release ) === 1 ? undefined : release.season
}

// The releases the website shows as still to come, with its names and dates
export function makeUpcomingList ( releases: StoredRelease[], today: string ): ReadmeList {
    const upcoming = sortReleases( getUpcoming( releases, today ) )
    const withoutPage = upcoming.filter( release => !release.url )

    return {
        entries: upcoming.map( release => ( {
            title: getReleaseLabel( release ),
            listing: null,
            url: getReleaseUrl( release ),
            editUrl: release.editUrl,
            date: release.date,
        } ) ),
        notes: withoutPage.length > 0 ? [ `No page yet for: ${ withoutPage.map( getReleaseLabel ).join( ', ' ) }.` ] : [],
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

function makeTitleLink ( { title, listing, url = listing ? `${ siteUrl }${ listing.endpoint }` : '' }: ListEntry ) {
    const safeTitle = title.replace( /[[\]<>`|\\]/g, '\\$&' )

    return url ? `[${ safeTitle }](${ url })` : safeTitle
}

function makeLine ( parts: Array<string | undefined | false> ) {
    return `- ${ parts.filter( Boolean ).join( ' - ' ) }`
}

function getEditLink ( { listing, editUrl = listing?.githubEditUrl }: ListEntry ) {
    return !!editUrl && `[Edit](${ editUrl })`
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
        .map( entry => makeLine( [ entry.date ? formatReleaseDate( entry.date ) : noDateLabel, makeTitleLink( entry ), getEditLink( entry ) ] ) )
        .join( '\n' )
}
