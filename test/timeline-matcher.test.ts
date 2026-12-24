import { expect, test } from 'vitest'

import { getYearAndMonth } from '~/src/helpers/node/listing.ts'
import {
    canonicalizeTimelineListings,
    getCanonicalTimelineListingKey,
} from '~/src/helpers/node/timeline-matcher.ts'
import type { Listing } from '~/src/helpers/types.ts'
import {
    getPublicMcuReleaseListings,
    getPublicMcuTimelineListings,
} from '~/src/helpers/node/public-mcu-listings.ts'

function getDuplicateKeys ( keys: string[] ) {
    const counts = new Map<string, number>()

    for ( const key of keys ) {
        counts.set( key, ( counts.get( key ) || 0 ) + 1 )
    }

    return Array.from( counts.entries() )
        .filter( ( [ , count ] ) => count > 1 )
        .map( ( [ key ] ) => key )
}

test( 'Year and month keep month precision', () => {
    expect( getYearAndMonth( '2015-04-10' ) ).toBe( '2015-04' )
    expect( getYearAndMonth( 'Summer 2026' ) ).toBe( '2026-08' )
    expect( getYearAndMonth( '2015' ) ).toBe( '' )
} )

test( 'Canonical TMDB IDs remain scoped to their media type', () => {
    const sharedFields = {
        id: 42,
        original_language: 'en',
        vote_average: 0,
    }
    const listings: Listing[] = [
        {
            ...sharedFields,
            title: 'Example Movie',
            release_date: '2027-05-01',
            media_type: 'movie',
            tags: [ 'movie' ],
        },
        {
            ...sharedFields,
            title: 'Example Series',
            first_air_date: '2027-06-01',
            media_type: 'tv',
            type: 'tv',
            tags: [ 'tv' ],
        },
    ]

    expect( canonicalizeTimelineListings( listings ) ).toHaveLength( 2 )
} )

test( 'Release listings are re-sorted after selecting the latest observation', () => {
    const listings: Listing[] = [
        {
            id: 1003596,
            title: 'Avengers 5',
            original_language: 'en',
            release_date: '2026-04-29',
            tags: [ 'movie' ],
        },
        {
            id: 1,
            title: 'Middle Release',
            original_language: 'en',
            release_date: '2026-07-01',
            tags: [ 'movie' ],
        },
        {
            id: 1003596,
            title: 'Avengers: Doomsday',
            original_language: 'en',
            release_date: '2026-12-18',
            tags: [ 'movie' ],
        },
    ]

    const canonicalListings = canonicalizeTimelineListings( listings, {
        sortByReleaseDate: true,
    } )

    expect( canonicalListings.map( listing => listing.title ) ).toEqual( [
        'Middle Release',
        'Avengers: Doomsday',
    ] )
} )

// Every season has a card of its own
function getCardKeys ( listings: Listing[], options = {} ) {
    return listings.map( listing => `${ getCanonicalTimelineListingKey( listing, options ) }|${ listing.homepageSeasonKey || '' }` )
}

// These two read the live files, which change on their own. They only name titles that are out.
test( 'Public MCU timeline listings show every season once, all from one page', async () => {
    const listings = await getPublicMcuTimelineListings()

    expect( getDuplicateKeys( getCardKeys( listings ) ) ).toEqual( [] )

    const expectedCanonicalIds = new Map( [
        [ 'Marvel\'s Daredevil', 61889 ],
        [ 'Marvel\'s Iron Fist', 62127 ],
        [ 'Marvel\'s Luke Cage', 62126 ],
        [ 'Marvel\'s The Punisher', 67178 ],
        [ 'What If...?', 91363 ],
    ] )

    for ( const [ title, expectedId ] of expectedCanonicalIds.entries() ) {
        const matchingListings = listings.filter( listing => listing.title === title )

        expect( matchingListings.length ).toBeGreaterThan( 0 )
        expect( new Set( matchingListings.map( listing => listing.id ) ) ).toEqual( new Set( [ expectedId ] ) )
        expect( matchingListings.every( listing => !!listing.logo_on_black ) ).toBe( true )
    }
} )

test( 'Public MCU release listings collapse current duplicate MCU cards', async () => {
    const listings = await getPublicMcuReleaseListings()

    expect( getDuplicateKeys( getCardKeys( listings, { collapseUndatedTitles: true } ) ) ).toEqual( [] )

    expect( listings.filter( listing => listing.title === 'What If...?' ) ).toHaveLength( 1 )
    expect( listings.filter( listing => listing.title === 'Spider-Man: Brand New Day' ) ).toHaveLength( 1 )
    expect( listings.filter( listing => listing.title === 'Spider-Man 4' ) ).toHaveLength( 0 )
    expect( listings.filter( listing => listing.title === 'Avengers: Doomsday' ) ).toHaveLength( 1 )
    expect( listings.filter( listing => listing.title === 'Avengers 5' ) ).toHaveLength( 0 )
} )
