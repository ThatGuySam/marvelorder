import { describe, expect, test } from 'vitest'

import { replaceReadmeList } from '~/src/helpers/node/readme.ts'
import {
    compareUpcoming,
    readCatalog,
    readUpcomingList,
} from '~/src/helpers/node/updater/compare-upcoming.ts'
import type { DisneyOrder } from '~/src/helpers/node/updater/disney-order.ts'
import type { McuRelease } from '~/src/helpers/node/updater/mcu-releases.ts'
import {
    makeDatedMarkdown,
    makeInUniverseList,
    makeNumberedMarkdown,
    makeUnplacedList,
    makeUpcomingList,
    makeViewingOrderList,
} from '~/src/helpers/node/updater/readme-lists.ts'
import type { StoredRelease } from '~/src/helpers/node/updater/stored-releases.ts'
import { makeUpdateSummary } from '~/src/helpers/node/updater/summary.ts'
import type { CatalogRow } from '~/src/helpers/node/updater/timeline-catalog.ts'
import type { Listing } from '~/src/helpers/types.ts'

const today = '2026-12-21'

let nextId = 9_000_000

function makeListing ( title: string, date: string, tags: string[], extra: Partial<Listing> = {} ): Listing {
    const id = nextId++

    return {
        id,
        title,
        slug: title.toLowerCase().replace( /[^a-z0-9]+/g, '-' ),
        original_language: 'en',
        tags,
        ...( tags.includes( 'tv' ) ? { first_air_date: date } : { release_date: date } ),
        ...extra,
    }
}

const mcuFilm = [ 'movie', 'company-420' ]
const mcuSeries = [ 'tv', 'company-420' ]

const listings = [
    makeListing( 'Iron Man', '2008-05-02', mcuFilm ),
    makeListing( 'Iron Man', '2010-10-01', [ 'tv' ] ),
    makeListing( 'The Incredible Hulk', '1982-09-18', [ 'tv' ] ),
    makeListing( 'The Incredible Hulk', '2008-06-12', mcuFilm ),
    makeListing( 'Marvel One-Shot: Agent Carter', '2013-09-24', mcuFilm ),
    makeListing( 'Marvel\'s Agent Carter', '2015-01-06', [ 'tv', 'company-38679' ] ),
    makeListing( 'Loki', '2021-06-09', mcuSeries ),
    makeListing( 'Marvel Studios Assembled: The Making of Loki', '2021-07-21', mcuFilm ),
    makeListing( 'Your Friendly Neighborhood Spider-Man', '2025-01-29', mcuSeries ),
    makeListing( 'Avengers: Doomsday', '2026-12-18', mcuFilm ),
    makeListing( 'Avengers: Secret Wars', '2027-12-16', mcuFilm ),
    makeListing( 'X-Men', '2000-07-13', [ 'movie' ] ),
]

const releases: McuRelease[] = [
    { title: 'Iron Man', type: 'film', date: '2008-05-02' },
    { title: 'The Incredible Hulk', type: 'film', date: '2008-06-13' },
    { title: 'Agent Carter', season: '1', type: 'series', date: '2015-01-06' },
    { title: 'Agent Carter', season: '2', type: 'series', date: '2016-01-19' },
    { title: 'Loki', season: '1', type: 'series', date: '2021-06-09' },
    { title: 'Loki', season: '2', type: 'series', date: '2023-10-05' },
    { title: 'Your Friendly Neighborhood Spider-Man', season: '1', type: 'series', date: '2025-01-29' },
    { title: 'Your Friendly Neighborhood Spider-Man', season: '2', type: 'series', date: '2027-01-13' },
    { title: 'Avengers: Doomsday', type: 'film', date: '2026-12-18' },
    { title: 'Avengers: Secret Wars', type: 'film', date: '2027-12-17' },
]

const order: DisneyOrder = {
    source: '',
    license: '',
    acceptedAt: today,
    entries: [
        { title: 'Agent Carter' },
        { title: 'Iron Man' },
        { title: 'The Incredible Hulk' },
        { title: 'Loki', season: 1 },
        { title: 'Loki', season: 2 },
    ],
}

describe( 'In-universe list', () => {
    const { entries } = makeInUniverseList( order, releases, listings, today )

    test( 'picks the MCU page between namesakes', () => {
        expect( entries.map( entry => [ entry.title, entry.listing?.release_date || entry.listing?.first_air_date, entry.label ] ) ).toEqual( [
            [ 'Marvel One-Shot: Agent Carter', '2013-09-24', '▶️ Short' ],
            [ 'Iron Man', '2008-05-02', '🎬 Movie' ],
            [ 'The Incredible Hulk', '2008-06-12', '🎬 Movie' ],
            [ 'Loki: Season 1', '2021-06-09', '📺 Series' ],
            [ 'Loki: Season 2', '2021-06-09', '📺 Series' ],
        ] )
    } )

    test( 'renders numbered links', () => {
        const [ firstLine ] = makeNumberedMarkdown( entries ).split( '\n' )

        expect( firstLine ).toMatch( /^- <kbd>1<\/kbd> - \[Marvel One-Shot: Agent Carter\]\(https:\/\/marvelorder\.com\/en\/marvel-one-shot-agent-carter-\d+\) - ▶️ Short - \[Edit\]\(https:\/\/github\.com\// )
    } )

    test( 'shows released titles Disney+ has not placed, without the shows it leaves out', () => {
        expect( makeUnplacedList( order, releases, listings, today ).entries.map( entry => entry.title ) ).toEqual( [ 'Avengers: Doomsday' ] )
        expect( makeUnplacedList( order, releases, listings, '2027-01-20' ).entries.map( entry => entry.title ) ).toEqual( [ 'Avengers: Doomsday' ] )
    } )
} )

describe( 'Upcoming list', () => {
    const page = 'https://marvelorder.com/en'
    const source = 'https://en.wikipedia.org/wiki/Outline_of_the_Marvel_Cinematic_Universe'
    const release = ( id: string, title: string, date: string, fields: Partial<StoredRelease> = {} ): StoredRelease => ( {
        id,
        title,
        type: 'movie',
        date,
        state: date ? 'upcoming' : 'undated',
        mcu: true,
        source,
        ...fields,
    } )
    const shared = [
        release( 'movie/1', 'Avengers: Doomsday', '2026-12-18', { state: 'released' } ),
        release( 'tv/2/season-3', 'X-Men \'97', '2027', { season: '3', type: 'tv', url: `${ page }/x-men-97-2` } ),
        release( 'movie/3', 'Avengers: Secret Wars', '2027-12-17', { url: `${ page }/avengers-secret-wars-3`, editUrl: 'https://github.com/ThatGuySam/marvelorder/blob/main/src/pages/en/avengers-secret-wars-3.md' } ),
        release( 'title/zodiac', 'Zodiac', '2028', { type: 'tv' } ),
        release( 'movie/4', 'Armor Wars', '', { url: `${ page }/armor-wars-4` } ),
        release( 'movie/5', 'Blade', '', { state: 'shelved' } ),
    ]

    test( 'holds what the website has ahead, soonest first and undated titles last', () => {
        const { entries, notes } = makeUpcomingList( shared, today )

        expect( makeDatedMarkdown( entries ).split( '\n' ) ).toEqual( [
            `- December 17, 2027 - [Avengers: Secret Wars](${ page }/avengers-secret-wars-3) - [Edit](https://github.com/ThatGuySam/marvelorder/blob/main/src/pages/en/avengers-secret-wars-3.md)`,
            `- 2027 - [X-Men '97: Season 3](${ page }/x-men-97-2)`,
            '- 2028 - [Zodiac](https://marvelorder.com/timeline/title/zodiac/)',
            `- No date yet - [Armor Wars](${ page }/armor-wars-4)`,
        ] )
        expect( notes ).toEqual( [ 'No page yet for: Zodiac.' ] )
    } )

    test( 'drops a title on its release day, also when the list is older than that', () => {
        const titles = ( day: string ) => makeUpcomingList( shared, day ).entries.map( entry => entry.title )

        expect( titles( '2027-12-16' ) ).toContain( 'Avengers: Secret Wars' )
        expect( titles( '2027-12-17' ) ).not.toContain( 'Avengers: Secret Wars' )
        expect( titles( '2027-12-31' ) ).toContain( 'X-Men \'97: Season 3' )
        expect( titles( '2028-01-01' ) ).not.toContain( 'X-Men \'97: Season 3' )
    } )

    test( 'can be read back and compared with the website, title by title', () => {
        const readme = `<!-- start-upcoming-list -->\n\n${ makeDatedMarkdown( makeUpcomingList( shared, today ).entries ) }\n\n<!-- end-upcoming-list -->`
        const inReadme = readUpcomingList( readme )
        const row = ( tmdb: string, title: string, date: string, season?: string ) => ( { tmdb, title, date, season } as CatalogRow )
        const website = readCatalog( [
            row( 'movie/1', 'Avengers: Doomsday', '2026-12-18' ),
            row( 'tv/2', 'X-Men \'97', '2027', 'Season 3' ),
            row( 'movie/3', 'Avengers: Secret Wars', '2027-12-17' ),
            row( 'title/zodiac', 'Zodiac', '2028' ),
            row( 'movie/4', 'Armor Wars', '' ),
        ], today )

        expect( compareUpcoming( inReadme, website ) ).toEqual( [] )
        expect( compareUpcoming( inReadme, [
            ...website.filter( ( { title } ) => title !== 'Armor Wars' ).map( entry => entry.title === 'Zodiac' ? { ...entry, date: 'February 2028' } : entry ),
            { title: 'Nova', date: '2029' },
        ] ) ).toEqual( [
            'Zodiac is "2028" in the README and "February 2028" on the website',
            'Armor Wars (No date yet) is only in the README',
            'Nova (2029) is only on the website',
        ] )
        expect( () => readUpcomingList( '' ) ).toThrowError( 'no Upcoming list' )
        expect( () => readUpcomingList( readme.replace( ' - [Zodiac]', ' [Zodiac]' ) ) ).toThrowError( 'cannot be read' )
    } )
} )

test( 'Viewing order reads the date style and missing types of the archived sheet', () => {
    const { entries } = makeViewingOrderList( [
        { TYPE: {}, TITLE: 'X-Men', RELEASE_DATE: '2000-07-14T04:00:00.000Z' },
        { TYPE: 'MOVIE', TITLE: 'Iron Man', RELEASE_DATE: '2008-05-02T04:00:00.000Z' },
        { TYPE: 'OTHER', TITLE: 'Burger King - Iron Man', RELEASE_DATE: '2008-04-29T04:00:00.000Z' },
        { TYPE: 'ABC', TITLE: 'Agent Carter Season 1 Episode 1: Now is Not the End', RELEASE_DATE: '2015-01-06T05:00:00.000Z' },
        { TYPE: 'ABC', TITLE: 'Agent Carter Season 2 Episode 1: The Lady in the Lake', RELEASE_DATE: '2016-01-19T05:00:00.000Z' },
    ] as any, listings )

    expect( entries.map( entry => [ entry.title, entry.label ] ) ).toEqual( [
        [ 'X-Men', '🎬 Movie' ],
        [ 'Iron Man', '🎬 Marvel Studios' ],
        [ 'Marvel\'s Agent Carter', '⚫️ ABC' ],
    ] )
} )

describe( 'README lists', () => {
    const makeList = ( count: number ) => Array.from( { length: count }, ( _, index ) => `- [Title ${ index }](https://marvelorder.com/en/title-${ index })` ).join( '\n' )
    const makeReadme = ( list: string ) => `Intro\n<!-- start-test-list -->\n\n${ list }\n\n<!-- end-test-list -->\nOutro`

    test( 'are replaced between their markers only', () => {
        const { readme, refusal } = replaceReadmeList( {
            readme: makeReadme( makeList( 10 ) ),
            markerString: 'test-list',
            list: makeList( 11 ),
            minimumShare: 0.9,
        } )

        expect( refusal ).toBe( '' )
        expect( readme ).toBe( makeReadme( makeList( 11 ) ) )
    } )

    test( 'are never emptied or cut short', () => {
        const readme = makeReadme( makeList( 10 ) )

        for ( const list of [ '', makeList( 8 ) ] ) {
            const result = replaceReadmeList( { readme, markerString: 'test-list', list, minimumShare: 0.9 } )

            expect( result.readme ).toBe( readme )
            expect( result.refusal ).toContain( 'the current one has 10' )
        }
    } )

    test( 'need their markers', () => {
        expect( () => replaceReadmeList( { readme: '', markerString: 'test-list', list: makeList( 1 ) } ) ).toThrowError( 'test-list' )
    } )
} )

test( 'Summary names stale sources and defuses source text', () => {
    const summary = makeUpdateSummary( {
        ranAt: '2026-12-21T10:00:00.000Z',
        releaseData: { from: 'this repository', checkedAt: '2026-10-14' },
        sources: [ {
            name: 'Disney+ order',
            status: 'refused',
            notes: [ 'bad\n::set-output name=x::<img src=x>' ],
            dataFrom: '2026-10-14',
            failingSince: '2026-12-01',
        } ],
        lists: [],
        changedFiles: [],
    } )

    expect( summary ).toContain( 'STALE: kept the last good data. Data from 2026-10-14. Failing since 2026-12-01.' )
    expect( summary ).not.toMatch( /^\s*::/m )
    expect( summary ).not.toContain( '<img' )
} )
