// Release dates for the pages Netlify builds, from the same list as the README and the timeline.
// Everything comes from checked-in files, so a build needs no network.

import storedReleases from '~/src/json/releases.json' with { type: 'json' }

import type { Listing } from '~/src/helpers/types.ts'
import { getDateString } from '~/src/helpers/listing.ts'
import { byDefaultListingSort } from '~/src/helpers/sort.ts'
import { canonicalizeTimelineListings } from '~/src/helpers/node/timeline-matcher.ts'
import { isSeriesListing } from '~/src/helpers/node/updater/find-listing.ts'
import {
    formatReleaseDate,
    getDaysBetween,
    isExactDate,
    isFutureDate,
    sameReleaseDays,
} from '~/src/helpers/node/updater/release-date.ts'
import {
    getTitleId,
    makeReleaseId,
} from '~/src/helpers/node/updater/release-id.ts'
import {
    getPageId,
    getUpcoming,
} from '~/src/helpers/node/updater/resolve-releases.ts'
import {
    getReleaseUrl,
    siteUrl,
    type StoredRelease,
} from '~/src/helpers/node/updater/stored-releases.ts'
import { getSeasonLabel } from '~/src/helpers/node/updater/timeline-catalog.ts'

const siteReleases = storedReleases.releases as StoredRelease[]

const untitledPattern = /\buntitled\b/i

export interface ReleaseOptions {
    // The day the page is built, unless a test says otherwise
    today?: string
    releases?: StoredRelease[]
}

export function getToday () {
    return new Date().toISOString().slice( 0, 10 )
}

export function withDate<T extends Listing> ( listing: T, date: string ): T {
    const dateField = isSeriesListing( listing ) ? 'first_air_date' : 'release_date'

    return { ...listing, release_date: undefined, first_air_date: undefined, [ dateField ]: date }
}

// Older names of a title keep their own page, and sometimes only one of those has the logo
export function withArtwork<T extends Listing> ( listing: T, allListings: Listing[] ): T {
    const logo = listing.logo_on_black || allListings.find( other => !!other.logo_on_black && getPageId( other ) === getPageId( listing ) )?.logo_on_black

    return logo ? { ...listing, logo_on_black: logo } : listing
}

export function isOut ( date: string, today: string ) {
    return date !== '' && !isFutureDate( date, today )
}

// The dates for the page of one title. Every season still to come has its own.
// A page that was built stays up for weeks, so it names the day instead of counting down to it.
export function getUpcomingDates ( listing: Listing, { today = getToday(), releases = siteReleases }: ReleaseOptions = {} ) {
    return getUpcoming( releases, today )
        .filter( release => release.date !== '' && getTitleId( release.id ) === getPageId( listing ) )
        .map( release => ( {
            label: release.season ? getSeasonLabel( release.season ) : 'Release date',
            date: formatReleaseDate( release.date ),
        } ) )
}

// A page can carry a working title for a long time after a film got its name
export function getPageTitle ( title: string, path: string, { releases = siteReleases }: ReleaseOptions = {} ) {
    const [ , id ] = path.match( /-(\d+)\/?$/ ) || []

    if ( !id || !untitledPattern.test( title ) ) {
        return title
    }

    const names = new Set( releases.filter( release => release.id.split( '/' )[ 1 ] === id ).map( release => release.title ) )

    // A film and a show can have the same number
    return names.size === 1 ? Array.from( names )[ 0 ] : title
}

// A title that is out keeps its date and its place. The same release differs by days between
// countries. A date that is off by months is from before a delay.
function isSettled ( date: string, release: StoredRelease, today: string ) {
    return isExactDate( date )
        && isOut( date, today )
        && isOut( release.date, today )
        && ( !isExactDate( release.date ) || getDaysBetween( date, release.date ) <= sameReleaseDays )
}

// Puts the shared dates and names on our own listings
export function withReleaseDates ( listings: Listing[], { today = getToday(), releases = siteReleases }: ReleaseOptions = {} ) {
    const releasesById = new Map( releases.map( release => [ release.id, release ] ) )

    return listings.map( ( listing ) => {
        const release = releasesById.get( makeReleaseId( getPageId( listing ), listing.homepageSeasonKey ) )

        if ( !release || isSettled( getDateString( listing ), release, today ) ) {
            return listing
        }

        return withDate( {
            ...listing,
            title: untitledPattern.test( listing.title ) ? release.title : listing.title,
        }, release.date )
    } )
}

function makeCard ( release: StoredRelease, listings: Listing[] ): Listing {
    const [ page ] = canonicalizeTimelineListings( listings.filter( listing => getPageId( listing ) === getTitleId( release.id ) ) )
    // The page the README links to, when a title has several
    const [ , slug ] = release.url?.match( /\/en\/(.+)-\d+$/ ) || []

    return withDate( {
        ...( page || {
            original_language: 'en',
            type: release.type,
            slug: release.id.replaceAll( '/', '-' ),
            pageUrl: getReleaseUrl( release ).replace( siteUrl, '' ),
        } ),
        ...( page && slug ? { slug } : {} ),
        title: release.title,
        ...( release.season ? { homepageSeasonKey: release.season, homepageSeasonLabel: getSeasonLabel( release.season ) } : {} ),
    }, release.date )
}

// Our listings that are out, in the order they came out, then everything the shared list
// has ahead. Rumors and dates that only TMDB has are not in that list, so they stay out.
export function makeReleaseOrder ( listings: Listing[], allListings: Listing[], options: ReleaseOptions = {} ) {
    const { today = getToday(), releases = siteReleases } = options

    return [
        ...withReleaseDates( listings, { today, releases } )
            .filter( listing => isOut( getDateString( listing ), today ) )
            .sort( byDefaultListingSort ),
        ...getUpcoming( releases, today )
            .filter( release => release.mcu )
            .map( release => makeCard( release, allListings ) ),
    ]
}
