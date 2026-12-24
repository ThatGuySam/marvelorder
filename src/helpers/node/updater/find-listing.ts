import {
    defaultFilters,
    isMarvelStudios,
    matchesFilters,
} from '~/src/helpers/listing-filters.ts'
import {
    ensureMappedListings,
    type MappedListing,
} from '~/src/helpers/node/listing.ts'
import { isPrimaryTimelineCandidate } from '~/src/helpers/node/timeline-matcher.ts'
import type { McuRelease } from '~/src/helpers/node/updater/mcu-releases.ts'
import {
    getDateSortValue,
    getDaysBetween,
    isExactDate,
    isReleaseDate,
    sameReleaseDays,
} from '~/src/helpers/node/updater/release-date.ts'
import { getTitleKey } from '~/src/helpers/node/updater/title-key.ts'
import type { Listing } from '~/src/helpers/types.ts'

export interface ListingTarget {
    title: string
    kind?: 'movie' | 'series'
    // First release of the title. For a series that is its first season.
    date?: string
}

export type ListingFinder = ( target: ListingTarget ) => MappedListing | null

// The first MCU release. Undated MCU titles never mean an older film or show.
const firstMcuMonth = '2008-04'

// The dates of a page and of its title drift apart when a film is delayed more than once.
// After this long it is a new film with an old name.
const longestDelayYears = 10

export function isSeriesListing ( listing: Pick<Listing, 'tags' | 'first_air_date' | 'type'> ) {
    return listing.type === 'tv' || !!listing.tags?.includes( 'tv' ) || !!listing.first_air_date
}

function getYear ( date: string ) {
    return Number( date.slice( 0, 4 ) )
}

// Marvel Studios does not use a name twice, so its page for a delayed title is still the right one
function isDelayed ( listing: MappedListing, { kind, date = '' }: ListingTarget ) {
    return isMarvelStudios( listing )
        && date >= firstMcuMonth
        && listing.dateString >= firstMcuMonth
        && Math.abs( getYear( date ) - getYear( listing.dateString ) ) <= longestDelayYears
        && ( !kind || isSeriesListing( listing ) === ( kind === 'series' ) )
}

function scoreListing ( listing: MappedListing, target: ListingTarget ) {
    const { kind, date = '' } = target
    const listingDate = listing.dateString
    let score = 0

    if ( isReleaseDate( date ) && isReleaseDate( listingDate ) ) {
        const isExact = isExactDate( date ) && isExactDate( listingDate )

        if ( isExact && getDaysBetween( date, listingDate ) <= sameReleaseDays ) {
            score += 100
        }
        else if ( Math.abs( getYear( date ) - getYear( listingDate ) ) > 1 && !isDelayed( listing, target ) ) {
            // The same title from another era
            return Number.NEGATIVE_INFINITY
        }
    }
    else if ( isReleaseDate( listingDate ) && listingDate < firstMcuMonth ) {
        return Number.NEGATIVE_INFINITY
    }

    if ( kind ) {
        score += isSeriesListing( listing ) === ( kind === 'series' ) ? 30 : -30
    }

    if ( isMarvelStudios( listing ) ) {
        score += 20
    }

    if ( listing.hasLogo ) {
        score += 5
    }

    return score
}

// Titles have to be equal. Dates, media type and studio then pick between namesakes.
// Every page counts, not one per TMDB id, because older names of a title keep their own page
// and the one to link is the page that carries the name we were asked for.
export function makeListingFinder ( listings: Listing[] ): ListingFinder {
    const isListed = matchesFilters( defaultFilters )
    const listingsByTitle = new Map<string, MappedListing[]>()

    for ( const listing of ensureMappedListings( listings ) ) {
        if ( !isPrimaryTimelineCandidate( listing ) || !isListed( listing ) ) {
            continue
        }

        const key = getTitleKey( listing.title )

        listingsByTitle.set( key, [ ...( listingsByTitle.get( key ) || [] ), listing ] )
    }

    return ( target ) => {
        let bestListing: MappedListing | null = null
        let bestScore = Number.NEGATIVE_INFINITY

        for ( const listing of listingsByTitle.get( getTitleKey( target.title ) ) || [] ) {
            const score = scoreListing( listing, target )

            if ( score > bestScore ) {
                bestListing = listing
                bestScore = score
            }
        }

        return bestListing
    }
}

// The page for a title is found by its first release, also when a later season is asked for
export function findReleaseListing ( findListing: ListingFinder, title: string, titleReleases: McuRelease[] ) {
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

// Names the title page behind an entry of the Disney+ order.
// TMDB numbers movies and shows separately, so an id alone is not enough.
export function makePageFinder ( listings: Listing[] ) {
    const findListing = makeListingFinder( listings )

    return ( { title, season }: { title: string, season?: number } ) => {
        const listing = findListing( { title, kind: season ? 'series' : undefined } )

        return listing ? `${ isSeriesListing( listing ) ? 'tv' : 'movie' }:${ listing.id }` : undefined
    }
}
