import { describe, expect, test } from 'vitest'

import { getDateString } from '~/src/helpers/listing.ts'
import { ensureMappedListing } from '~/src/helpers/node/listing.ts'
import {
    getPublicMcuTimelineListings,
    isMoreThanAPlan,
} from '~/src/helpers/node/public-mcu-listings.ts'
import {
    getPageTitle,
    getUpcomingDates,
    makeReleaseOrder,
    withReleaseDates,
} from '~/src/helpers/node/release-pages.ts'
import type { StoredRelease } from '~/src/helpers/node/updater/stored-releases.ts'
import type { Listing } from '~/src/helpers/types.ts'

// Invented data, because the real lists change on their own
const today = '2026-12-23'
const source = 'https://en.wikipedia.org/wiki/Outline_of_the_Marvel_Cinematic_Universe'

function film ( id: number, title: string, date: string, extra: Partial<Listing> = {} ): Listing {
    return { id, title, slug: title.toLowerCase().replaceAll( '\'', '' ).replace( /[^a-z0-9]+/g, '-' ), original_language: 'en', tags: [ 'movie', 'company-420' ], release_date: date, ...extra }
}

const show = ( id: number, title: string, date: string ): Listing => ( { ...film( id, title, '' ), tags: [ 'tv', 'company-420' ], release_date: undefined, first_air_date: date } )

const release = ( id: string, title: string, date: string, fields: Partial<StoredRelease> = {} ): StoredRelease => ( {
    id,
    title,
    type: id.startsWith( 'movie/' ) ? 'movie' : 'tv',
    date,
    state: date === '' ? 'undated' : ( date > today ? 'upcoming' : 'released' ),
    mcu: true,
    source,
    ...fields,
} )

const listings = [
    film( 1, 'Iron Man', '2008-05-02' ),
    show( 2, 'X-Men \'97', '2024-03-20' ),
    // Out, with the day from another country
    film( 3, 'Avengers: Doomsday', '2026-12-16' ),
    // Only TMDB has this date
    film( 4, 'Doctor Strange: Time Runs Out', '2027-02-12' ),
    film( 5, 'Ghost Rider', '2028' ),
    film( 6, 'Untitled X-Men Film', '' ),
    film( 6, 'Untitled X-Men Movie', '', { logo_on_black: '/x-men.webp' } ),
    // A rumor
    film( 7, 'Thor V', '' ),
    film( 8, 'Armor Wars', '2028-01-01' ),
    // Was due, and then it was delayed
    film( 9, 'Late Film', '2026-12-01' ),
]

const releases = [
    release( 'movie/3', 'Avengers: Doomsday', '2026-12-18' ),
    release( 'tv/2/season-3', 'X-Men \'97', '2027', { season: '3', url: 'https://marvelorder.com/en/x-men-97-2' } ),
    release( 'movie/9', 'Late Film', '2027-05-07' ),
    release( 'movie/10', 'A Sony Film', '2027-06-18', { mcu: false } ),
    release( 'movie/6', 'X-Men', '2028-05-05', { url: 'https://marvelorder.com/en/untitled-x-men-film-6' } ),
    release( 'movie/5', 'Ghost Rider', '2028-07-28', { url: 'https://marvelorder.com/en/ghost-rider-5' } ),
    release( 'title/zodiac', 'Zodiac', '2028' ),
    release( 'movie/8', 'Armor Wars', '' ),
    release( 'movie/11', 'Blade', '', { state: 'shelved' } ),
]

const options = { today, releases }

describe( 'Title pages', () => {
    test( 'name the shared date of every release still to come', () => {
        expect( getUpcomingDates( listings[ 4 ], options ) ).toEqual( [ { label: 'Release date', date: 'July 28, 2028' } ] )
        expect( getUpcomingDates( listings[ 1 ], options ) ).toEqual( [ { label: 'Season 3', date: '2027' } ] )
    } )

    test( 'name no date for titles that are out, undated, or dated by TMDB alone', () => {
        for ( const index of [ 0, 2, 3, 7, 8 ] ) {
            const { length } = getUpcomingDates( listings[ index ], options )

            expect( [ listings[ index ].title, length ] ).toEqual( [ listings[ index ].title, 0 ] )
        }
    } )

    test( 'take the name of a film once it has one', () => {
        expect( getPageTitle( 'Untitled X-Men Film', '/en/untitled-x-men-film-6/', options ) ).toBe( 'X-Men' )
        expect( getPageTitle( 'Untitled Nova Film', '/en/untitled-nova-film-99', options ) ).toBe( 'Untitled Nova Film' )
        expect( getPageTitle( 'Ghost Rider (2007)', '/en/ghost-rider-5', options ) ).toBe( 'Ghost Rider (2007)' )
    } )
} )

describe( 'Release order', () => {
    test( 'does not count a rumor as released once its TMDB date has passed', () => {
        expect( isMoreThanAPlan( film( 1, 'Iron Man', '2008-05-02' ) ) ).toBe( true )
        expect( isMoreThanAPlan( film( 3, 'Avengers: Doomsday', '2099-01-01' ) ) ).toBe( true )
        expect( isMoreThanAPlan( film( 4, 'A Film Nobody Announced', '2099-01-01' ) ) ).toBe( false )
    } )

    const order = makeReleaseOrder( listings, listings, options ).map( listing => ensureMappedListing( listing ) )

    test( 'keeps titles that are out as they were, and takes everything ahead from the shared list', () => {
        expect( order.map( listing => [ listing.title, listing.homepageSeasonLabel || '', getDateString( listing ), listing.endpoint ] ) ).toEqual( [
            [ 'Iron Man', '', '2008-05-02', '/en/iron-man-1' ],
            [ 'X-Men \'97', '', '2024-03-20', '/en/x-men-97-2' ],
            [ 'Avengers: Doomsday', '', '2026-12-16', '/en/avengers-doomsday-3' ],
            [ 'X-Men \'97', 'Season 3', '2027', '/en/x-men-97-2' ],
            [ 'Late Film', '', '2027-05-07', '/en/late-film-9' ],
            [ 'X-Men', '', '2028-05-05', '/en/untitled-x-men-film-6' ],
            [ 'Ghost Rider', '', '2028-07-28', '/en/ghost-rider-5' ],
            [ 'Zodiac', '', '2028', '/timeline/title/zodiac/' ],
            [ 'Armor Wars', '', '', '/en/armor-wars-8' ],
        ] )
    } )

    test( 'gives every card its own id and an edit link that exists', () => {
        expect( new Set( order.map( listing => listing.elementId ) ).size ).toBe( order.length )
        expect( order.find( listing => listing.title === 'Zodiac' )?.githubEditUrl ).toMatch( /src\/json\/release-corrections\.json$/ )
        expect( order.find( listing => listing.title === 'X-Men' )?.logo_on_black ).toBe( '/x-men.webp' )
    } )

    // The two pages of the X-Men film are one by the time a list gets here
    test( 'moves a title over on its day', () => {
        const titles = makeReleaseOrder( listings, listings, { today: '2028-07-28', releases } ).map( listing => listing.title )

        expect( titles ).toEqual( [ 'Iron Man', 'X-Men \'97', 'Avengers: Doomsday', 'Doctor Strange: Time Runs Out', 'Late Film', 'X-Men', 'X-Men', 'Ghost Rider', 'Zodiac', 'Armor Wars' ] )
    } )
} )

test( 'Dates and names on the old homepage follow the shared list', () => {
    const [ , , doomsday, , ghostRider, xMen, , , armorWars, late ] = withReleaseDates( listings, options )

    expect( doomsday ).toBe( listings[ 2 ] )
    expect( [ ghostRider, xMen, armorWars, late ].map( listing => [ listing.title, getDateString( listing ) ] ) ).toEqual( [
        [ 'Ghost Rider', '2028-07-28' ],
        [ 'X-Men', '2028-05-05' ],
        [ 'Armor Wars', '' ],
        [ 'Late Film', '2027-05-07' ],
    ] )
} )

test( 'Timeline order follows Disney+, season by season, with unplaced titles at the end', async () => {
    const listings = await getPublicMcuTimelineListings( {
        today,
        order: { source, license: '', acceptedAt: today, entries: [ { title: 'Iron Man' }, { title: 'Loki', season: 1 }, { title: 'I Am Groot', season: 2 }, { title: 'Loki', season: 2 }, { title: 'A Title Without A Page' } ] },
        releases: [
            { title: 'Iron Man', type: 'film', date: '2008-05-02' },
            { title: 'Loki', season: '1', type: 'series', date: '2021-06-09' },
            { title: 'Loki', season: '2', type: 'series', date: '2023-10-05' },
            { title: 'Avengers: Doomsday', type: 'film', date: '2026-12-18' },
            { title: 'Avengers: Secret Wars', type: 'film', date: '2027-12-17' },
        ],
    } )

    expect( listings.map( listing => [ listing.title, listing.homepageSeasonLabel || '', getDateString( listing ).slice( 0, 7 ) ] ) ).toEqual( [
        [ 'Iron Man', '', '2008-05' ],
        [ 'Loki', 'Season 1', '2021-06' ],
        [ 'I Am Groot', 'Season 2', '2023-09' ],
        [ 'Loki', 'Season 2', '2023-10' ],
        [ 'A Title Without A Page', '', '' ],
        [ 'Avengers: Doomsday', 'Not placed by Disney+ yet', '2026-12' ],
    ] )
    expect( listings.map( listing => ensureMappedListing( listing ).endpoint )[ 4 ] ).toBe( '/timeline/' )
} )
