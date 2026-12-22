import { readFileSync } from 'node:fs'

import { describe, expect, test } from 'vitest'

import {
    decideDisneyOrder,
    parseDisneyOrder,
    type DisneyOrder,
    type OrderEntry,
} from '~/src/helpers/node/updater/disney-order.ts'
import {
    decideMcuReleases,
    isBackedRelease,
    parseMcuReleases,
    type McuRelease,
    type McuReleases,
} from '~/src/helpers/node/updater/mcu-releases.ts'
import {
    formatReleaseDate,
    isFutureDate,
    isReleaseDate,
} from '~/src/helpers/node/updater/release-date.ts'
import { UpdateState } from '~/src/helpers/node/updater/state.ts'
import { getTitleKey } from '~/src/helpers/node/updater/title-key.ts'

const orderHtml = readFileSync( 'test/fixtures/wikipedia-disney-order.html', 'utf8' )
const outlineHtml = readFileSync( 'test/fixtures/wikipedia-mcu-outline.html', 'utf8' )

const dayMs = 24 * 60 * 60 * 1000
const start = Date.parse( '2026-12-21T10:00:00Z' )

// Runs a source once a day, carrying data and state over the way the real runs do
function makeDailyRuns<Data, Parsed> ( decide: ( previous: Data | null, parsed: Parsed, state: UpdateState ) => { data: Data, status: string, notes: string[] }, first: Data ) {
    let data = first
    let saved = {}

    return ( day: number, parsed: Parsed ) => {
        const state = new UpdateState( saved, new Date( start + day * dayMs ) )
        const decision = decide( data, parsed, state )

        data = decision.data
        saved = JSON.parse( JSON.stringify( state ) )

        return { ...decision, saved: saved as ReturnType<UpdateState[ 'toJSON' ]> }
    }
}

describe( 'Release dates', () => {
    test( 'keep their precision', () => {
        expect( formatReleaseDate( '2027-01-13' ) ).toBe( 'January 13, 2027' )
        expect( formatReleaseDate( '2027-03' ) ).toBe( 'March 2027' )
        expect( formatReleaseDate( '2028' ) ).toBe( '2028' )
        expect( isReleaseDate( '2027-02-30' ) ).toBe( false )
        expect( isReleaseDate( 'Fall 2027' ) ).toBe( false )
    } )

    test( 'stop being upcoming on the release day, or when the window ends', () => {
        expect( isFutureDate( '2026-12-18', '2026-12-17' ) ).toBe( true )
        expect( isFutureDate( '2026-12-18', '2026-12-18' ) ).toBe( false )
        expect( isFutureDate( '2026-12', '2026-12-31' ) ).toBe( true )
        expect( isFutureDate( '2026-12', '2027-01-01' ) ).toBe( false )
        expect( isFutureDate( '', '2026-12-21' ) ).toBe( false )
    } )
} )

test( 'State moves its date once a month, so the schedule never goes 60 days without a commit', () => {
    const getCheckedAt = ( day: string ) => new UpdateState( { checkedAt: '2026-12-21' }, new Date( day ) ).toJSON().checkedAt

    expect( getCheckedAt( '2027-01-19' ) ).toBe( '2026-12-21' )
    expect( getCheckedAt( '2027-01-20' ) ).toBe( '2027-01-20' )
} )

test( 'Title keys join the spellings sources use for one title', () => {
    expect( getTitleKey( 'Untitled X-Men film' ) ).toBe( getTitleKey( 'X-Men' ) )
    expect( getTitleKey( 'Black Panther III' ) ).toBe( getTitleKey( 'Black Panther 3' ) )
    expect( getTitleKey( 'The Punisher' ) ).toBe( getTitleKey( 'Marvel\'s The Punisher' ) )
    expect( getTitleKey( 'Iron Man 2' ) ).not.toBe( getTitleKey( 'Iron Man 3' ) )
} )

describe( 'Disney+ order', () => {
    const entries = parseDisneyOrder( orderHtml )
    const accepted: DisneyOrder = {
        source: '',
        license: '',
        acceptedAt: '2026-12-01',
        entries,
    }

    test( 'reads titles and seasons without footnotes', () => {
        expect( entries ).toHaveLength( 81 )
        expect( entries[ 1 ] ).toEqual( { title: 'Captain America: The First Avenger' } )
        expect( entries ).toContainEqual( { title: 'I Am Groot', season: 1 } )
        expect( entries ).toContainEqual( { title: 'Spider-Man: Homecoming' } )
        expect( entries.at( -1 ) ).toEqual( { title: 'VisionQuest' } )
    } )

    test( 'skips a title the page itself doubts', () => {
        const [ firstItem ] = orderHtml.match( /<li>.*?<\/li>/s ) || []
        const doubted = firstItem?.replace( '</li>', '<sup class="noprint Inline-Template">[citation needed]</sup></li>' )

        expect( parseDisneyOrder( orderHtml.replace( String( firstItem ), String( doubted ) ) ) ).toEqual( entries.slice( 1 ) )
    } )

    test( 'survives a reworded table caption once it knows the titles', () => {
        const reworded = orderHtml.replace( /complete timeline order/g, 'watch order' )

        expect( parseDisneyOrder( reworded, entries ) ).toHaveLength( 81 )
        expect( () => parseDisneyOrder( reworded ) ).toThrowError( 'found 0 titles' )
    } )

    test( 'rejects a cut, doubled or defaced list', () => {
        const items = orderHtml.match( /<li>.*?<\/li>/gs ) || []

        expect( () => parseDisneyOrder( orderHtml.replace( items.slice( 20 ).join( '\n' ), '' ) ) ).toThrowError( 'expected at least 60' )
        expect( () => parseDisneyOrder( orderHtml.replace( items[ 4 ], items[ 5 ] ) ) ).toThrowError( 'twice' )
        expect( () => parseDisneyOrder( orderHtml.replace( items[ 4 ], '<li>Visit www.example.com</li>' ) ) ).toThrowError( 'not a title' )
    } )

    test( 'publishes a new title on the second day it is there', () => {
        const run = makeDailyRuns( decideDisneyOrder, accepted )
        const withDoomsday = [ ...entries, { title: 'Avengers: Doomsday' } ]

        const first = run( 0, withDoomsday )

        expect( first.status ).toBe( 'waiting' )
        expect( first.data.entries ).toHaveLength( 81 )

        const second = run( 1, withDoomsday )

        expect( second.status ).toBe( 'updated' )
        expect( second.data.entries.at( -1 )?.title ).toBe( 'Avengers: Doomsday' )
        expect( second.data.acceptedAt ).toBe( '2026-12-22' )
        expect( second.saved.candidates ).toEqual( {} )
        expect( run( 2, withDoomsday ).status ).toBe( 'unchanged' )
    } )

    test( 'forgets an edit that was undone', () => {
        const run = makeDailyRuns( decideDisneyOrder, accepted )

        run( 0, [ { title: 'My Fan Film' }, ...entries ] )

        const undone = run( 1, entries )

        expect( undone.status ).toBe( 'unchanged' )
        expect( undone.saved.candidates ).toEqual( {} )
    } )

    test( 'never loses a title the page stops listing', () => {
        const run = makeDailyRuns( decideDisneyOrder, accepted )
        const index = entries.findIndex( entry => entry.title === 'Jessica Jones' && entry.season === 3 )
        const without = entries.filter( ( _, position ) => position !== index )

        for ( const day of [ 0, 1, 7, 60 ] ) {
            const { data, status, notes, saved } = run( day, without )

            expect( data.entries ).toEqual( entries )
            expect( status ).toBe( 'unchanged' )
            expect( notes.join( ' ' ) ).toContain( 'Jessica Jones: Season 3 (since 2026-12-21)' )
            expect( Object.keys( saved.candidates ) ).toHaveLength( 1 )
        }

        // New titles still arrive, and the kept one stays where it was
        const withDoomsday = [ ...without, { title: 'Avengers: Doomsday' } ]

        run( 61, withDoomsday )
        expect( run( 62, withDoomsday ).data.entries ).toEqual( [ ...entries, { title: 'Avengers: Doomsday' } ] )

        // Back on the page, so there is nothing left to remember
        expect( run( 63, [ ...entries, { title: 'Avengers: Doomsday' } ] ).saved.candidates ).toEqual( {} )
    } )

    test( 'refuses a page that lost many titles at once', () => {
        const run = makeDailyRuns( decideDisneyOrder, accepted )

        for ( const day of [ 0, 7, 30 ] ) {
            const { data, status, saved } = run( day, entries.slice( 12 ) )

            expect( status ).toBe( 'refused' )
            expect( data.entries ).toHaveLength( 81 )
            expect( saved.candidates ).toEqual( {} )
        }
    } )

    test( 'replaces a show with its seasons after a week', () => {
        const run = makeDailyRuns( decideDisneyOrder, accepted )
        const split = [
            ...entries.map( entry => entry.title === 'Wonder Man' ? { ...entry, season: 1 } : entry ),
            { title: 'Wonder Man', season: 2 },
        ]

        expect( run( 0, split ).status ).toBe( 'waiting' )
        expect( run( 6, split ).data.entries ).toEqual( entries )
        expect( run( 7, split ).data.entries ).toEqual( split )
    } )

    test( 'takes a new name only when both names lead to the same title page', () => {
        const renamed = entries.map( entry => entry.title === 'Thunderbolts*' ? { title: 'The New Avengers' } : entry )
        const makeRun = ( pages: Record<string, string> ) => makeDailyRuns<DisneyOrder, OrderEntry[]>(
            ( previous, parsed, state ) => decideDisneyOrder( previous, parsed, state, entry => pages[ entry.title ] ),
            accepted,
        )

        const samePage = makeRun( { 'Thunderbolts*': 'movie:986056', 'The New Avengers': 'movie:986056' } )

        samePage( 0, renamed )
        expect( samePage( 7, renamed ).data.entries ).toEqual( renamed )

        // Nothing says what the new name is, so the old one stays
        const unknownPage = makeRun( { 'Thunderbolts*': 'movie:986056' } )

        unknownPage( 0, renamed )

        const held = unknownPage( 30, renamed )

        expect( held.data.entries ).toEqual( entries )
        expect( held.notes.join( ' ' ) ).toContain( 'The New Avengers' )
    } )
} )

describe( 'MCU releases', () => {
    const observed = parseMcuReleases( outlineHtml )
    const accepted: McuReleases = {
        source: '',
        license: '',
        acceptedAt: '2026-12-01',
        releases: observed,
    }

    const change = ( title: string, date: string ) => observed.map( release => release.title === title ? { ...release, date } : release )
    const find = ( releases: McuRelease[], title: string ) => releases.find( release => release.title === title )

    test( 'reads films, spanning season rows and specials', () => {
        expect( observed ).toHaveLength( 108 )
        expect( observed ).toContainEqual( { title: 'Avengers: Doomsday', type: 'film', date: '2026-12-18' } )
        expect( observed ).toContainEqual( { title: 'Armor Wars', type: 'film', date: '' } )
        expect( observed ).toContainEqual( { title: 'Daredevil: Born Again', season: '3', type: 'series', date: '2027-03' } )
        expect( observed ).toContainEqual( { title: 'Marvel Zombies', season: 'The Winter Soldier', type: 'series', date: '2027-10' } )
        expect( observed ).toContainEqual( { title: 'The Punisher: One Last Kill', type: 'special', date: '2026-05-12' } )
    } )

    test( 'holds back a date the page itself doubts, and only that date', () => {
        const getDates = ( html: string ) => parseMcuReleases( html )
            .filter( release => release.title === 'Your Friendly Neighborhood Spider-Man' )
            .map( release => release.date )

        // Seasons 3 and 4 are marked "better source needed"
        expect( getDates( outlineHtml ) ).toEqual( [ '2025-01-29', '2027-01-13', '', '' ] )
        expect( find( observed, 'Zodiac' )?.date ).toBe( '2028' )

        // A doubt about another cell says nothing about the date
        const doubtedDirector = outlineHtml.replace( 'Stu Livingston and Liza Singer', '$&<sup class="noprint Inline-Template">[citation needed]</sup>' )

        expect( doubtedDirector ).not.toBe( outlineHtml )
        expect( getDates( doubtedDirector ) ).toEqual( getDates( outlineHtml ) )
    } )

    test( 'leaves out shorts, in-universe clips and comics', () => {
        const titles = observed.map( release => release.title )

        expect( titles ).not.toContain( 'Item 47' )
        expect( titles.filter( title => /WHIH|First Foes|Team Thor/.test( title ) ) ).toEqual( [] )
    } )

    test( 'rejects a page that lost its tables', () => {
        expect( () => parseMcuReleases( '<p>Moved</p>' ) ).toThrowError( 'found 0 releases' )
        expect( () => parseMcuReleases( outlineHtml.slice( 0, 20_000 ) ) ).toThrowError()
    } )

    test( 'moves a date on the second day and only then', () => {
        const run = makeDailyRuns( decideMcuReleases, accepted )
        const delayed = change( 'Avengers: Secret Wars', '2028-05-01' )

        const first = run( 0, delayed )

        expect( first.status ).toBe( 'waiting' )
        expect( find( first.data.releases, 'Avengers: Secret Wars' )?.date ).toBe( '2027-12-17' )

        const second = run( 1, delayed )

        expect( second.status ).toBe( 'updated' )
        expect( find( second.data.releases, 'Avengers: Secret Wars' )?.date ).toBe( '2028-05-01' )
        expect( second.saved.candidates ).toEqual( {} )
    } )

    test( 'keeps a date the source blurs, but stops showing it after two weeks', () => {
        const run = makeDailyRuns( decideMcuReleases, accepted )
        const blurred = change( 'Ghost Rider', '2028' )

        const first = find( run( 0, blurred ).data.releases, 'Ghost Rider' ) as McuRelease

        expect( first ).toMatchObject( { date: '2028-07-28', unconfirmedSince: '2026-12-21' } )
        expect( isBackedRelease( first, '2026-12-30' ) ).toBe( true )
        expect( isBackedRelease( first, '2027-01-10' ) ).toBe( false )

        const later = run( 40, blurred )

        expect( later.status ).toBe( 'unchanged' )
        expect( find( later.data.releases, 'Ghost Rider' ) ).toEqual( first )

        // The source gives the day again
        expect( find( run( 41, observed ).data.releases, 'Ghost Rider' ) ).not.toHaveProperty( 'unconfirmedSince' )
    } )

    test( 'never changes a date from the past', () => {
        const run = makeDailyRuns( decideMcuReleases, accepted )
        const wrong = change( 'Iron Man', '2030-01-01' )

        run( 0, wrong )

        expect( find( run( 9, wrong ).data.releases, 'Iron Man' )?.date ).toBe( '2008-05-02' )
    } )

    test( 'follows a film that got its real title', () => {
        const run = makeDailyRuns( decideMcuReleases, accepted )
        const renamed = observed.map( release => release.title === 'Ghost Rider' ? { ...release, title: 'Spirits of Vengeance' } : release )

        run( 0, renamed )

        const { releases } = run( 1, renamed ).data

        expect( find( releases, 'Spirits of Vengeance' )?.date ).toBe( '2028-07-28' )
        expect( find( releases, 'Ghost Rider' ) ).toBeUndefined()
        expect( releases ).toHaveLength( observed.length )
    } )

    test( 'refuses a page that lost many rows or changed many at once', () => {
        const run = makeDailyRuns( decideMcuReleases, accepted )

        expect( run( 0, observed.slice( 20 ) ).status ).toBe( 'refused' )

        const invented = Array.from( { length: 40 }, ( _, index ): McuRelease => ( { title: `Invented ${ index }`, type: 'film', date: '2028-01-01' } ) )

        expect( run( 1, [ ...observed, ...invented ] ).status ).toBe( 'refused' )
        expect( run( 2, [ ...observed, ...invented ] ).data.releases ).toHaveLength( observed.length )
    } )

    test( 'takes a large but believable change after a week', () => {
        const run = makeDailyRuns( decideMcuReleases, accepted )
        const slate = [ ...observed, ...Array.from( { length: 10 }, ( _, index ): McuRelease => ( { title: `Phase Eight ${ index }`, type: 'film', date: '2030-01-01' } ) ) ]

        run( 0, slate )

        expect( run( 2, slate ).data.releases ).toHaveLength( observed.length )
        expect( run( 7, slate ).data.releases ).toHaveLength( observed.length + 10 )
    } )
} )
