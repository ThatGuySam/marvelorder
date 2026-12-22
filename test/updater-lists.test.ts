import { describe, expect, test } from 'vitest'

import { replaceReadmeList } from '~/src/helpers/node/readme.ts'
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
import { makeUpdateSummary } from '~/src/helpers/node/updater/summary.ts'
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
    makeListing( 'Untitled X-Men Film', '', mcuFilm ),
    makeListing( 'Doctor Strange: Time Runs Out', '2027-02-12', mcuFilm ),
    makeListing( 'A Sony Film', '2027-06-18', [ 'movie', 'company-7505' ] ),
    makeListing( 'A Film Without A Date', '', [ 'movie', 'company-7505' ] ),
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
    { title: 'Untitled X-Men film', type: 'film', date: '2028-05-05' },
    { title: 'Zodiac', season: '1', type: 'series', date: '2028' },
    { title: 'Armor Wars', type: 'film', date: '' },
    { title: 'A Pulled Film', type: 'film', date: '2027-05-01', unconfirmedSince: '2026-11-01' },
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
    const upcoming = makeUpcomingList( releases, listings, today )

    test( 'holds dated future titles and new seasons, soonest first', () => {
        expect( makeDatedMarkdown( upcoming.entries ).replace( / - \[Edit].*$/gm, '' ).replace( /\]\(.*?\)/g, ']' ).split( '\n' ) ).toEqual( [
            '- January 13, 2027 - [Your Friendly Neighborhood Spider-Man: Season 2]',
            '- June 18, 2027 - [A Sony Film]',
            '- December 17, 2027 - [Avengers: Secret Wars]',
            '- May 5, 2028 - [Untitled X-Men Film]',
            '- 2028 - Zodiac',
        ] )
    } )

    test( 'leaves out Marvel Studios dates nothing else confirms, and says so', () => {
        expect( upcoming.notes.join( ' ' ) ).toContain( 'only TMDB has a date: Doctor Strange: Time Runs Out (2027-02-12)' )
    } )

    test( 'does not bring a date back from our own page once the release tables stop backing it', () => {
        // Our page for this title has a date checked by hand
        const secretWars = makeListing( 'Avengers: Secret Wars', '2027-12-16', mcuFilm, { id: 1003598 } )
        const slipped = releases.map( release => release.title === secretWars.title
            ? { ...release, unconfirmedSince: '2026-12-21' }
            : release )
        const getTitles = ( tables: McuRelease[], day: string ) => makeUpcomingList( tables, [ ...listings.filter( listing => listing.title !== secretWars.title ), secretWars ], day )
            .entries.map( entry => entry.title )

        expect( getTitles( releases, '2027-01-07' ) ).toContain( secretWars.title )
        expect( getTitles( slipped, '2026-12-23' ) ).toContain( secretWars.title )
        expect( getTitles( slipped, '2027-01-07' ) ).not.toContain( secretWars.title )
        expect( getTitles( slipped, '2027-06-01' ) ).not.toContain( secretWars.title )
    } )

    test( 'drops a title on its release day', () => {
        const titles = ( day: string ) => makeUpcomingList( releases, listings, day ).entries.map( entry => entry.title )

        expect( titles( '2026-12-17' ) ).toContain( 'Avengers: Doomsday' )
        expect( titles( '2026-12-18' ) ).not.toContain( 'Avengers: Doomsday' )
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
