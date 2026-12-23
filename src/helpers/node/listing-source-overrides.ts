import type { Listing } from '~/src/helpers/types.ts'

import {
    checkedInCorrections,
    isCorrectionFor,
    pickPageDate,
} from '~/src/helpers/node/updater/corrections.ts'

function isMeaningfulString ( value: unknown ): value is string {
    return typeof value === 'string' && value.trim().length > 0
}

// The hand-checked date for a title page, if there is one.
// Corrections for a later season say nothing about the page, which carries the first release.
export function getAuthoritativeReleaseDateOverride ( listing: Pick<Listing, 'id'> & Partial<Pick<Listing, 'title'>> ) {
    if ( typeof listing.id !== 'number' ) {
        return null
    }

    const correction = checkedInCorrections.find( correction => !correction.season
        && !!correction.date
        && correction.id.split( '/' )[ 1 ] === String( listing.id )
        && isCorrectionFor( correction, listing.title ) )

    if ( !correction?.date ) {
        return null
    }

    return {
        ...correction,
        date: correction.date,
        dateField: correction.id.startsWith( 'tv/' ) ? 'first_air_date' as const : 'release_date' as const,
    }
}

export function normalizeListingObservation (
    listing: Listing,
    tmdbListing: Partial<Listing> = {},
) {
    const normalizedListing: Listing = {
        ...listing,
    }

    if ( normalizedListing.release_date === '' && isMeaningfulString( tmdbListing.release_date ) ) {
        normalizedListing.release_date = tmdbListing.release_date
    }

    if ( normalizedListing.first_air_date === '' && isMeaningfulString( tmdbListing.first_air_date ) ) {
        normalizedListing.first_air_date = tmdbListing.first_air_date
    }

    const override = getAuthoritativeReleaseDateOverride( normalizedListing )

    if ( override ) {
        const pageDate = normalizedListing[ override.dateField ]

        normalizedListing[ override.dateField ] = pickPageDate( isMeaningfulString( pageDate ) ? pageDate : '', override )
    }

    return normalizedListing
}
