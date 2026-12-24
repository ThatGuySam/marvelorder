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
    getShownDate,
    isBackedRelease,
    isGoneRelease,
    isReleased,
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

        expect( find( releases, 'Spirits of Vengeance' ) ).toMatchObject( { date: '2028-07-28', formerly: [ 'Ghost Rider' ] } )
        expect( find( releases, 'Ghost Rider' ) ).toBeUndefined()
        expect( releases ).toHaveLength( observed.length )
    } )

    // One day of the source after another. Returns what we have after the last one.
    const follow = ( title: string, ...steps: Array<[ day: number, releases: McuRelease[] ]> ) => {
        const run = makeDailyRuns( decideMcuReleases, accepted )
        let row: McuRelease | undefined

        for ( const [ day, releases ] of steps ) {
            row = find( run( day, releases ).data.releases, title )
        }

        return row as McuRelease
    }

    const days = ( from: number, to: number, releases: McuRelease[] ) => Array.from( { length: to - from + 1 }, ( _, index ): [ number, McuRelease[] ] => [ from + index, releases ] )

    test( 'survives a wrong year that says a title is long out', () => {
        const typo = change( 'Avengers: Secret Wars', '2017-12-17' )

        // However long it stands
        expect( follow( 'Avengers: Secret Wars', ...days( 0, 60, typo ) ) ).toMatchObject( { date: '2027-12-17', unconfirmedSince: '2026-12-21' } )
        expect( follow( 'Avengers: Secret Wars', ...days( 0, 3, typo ), [ 4, observed ] ) ).toEqual( find( observed, 'Avengers: Secret Wars' ) )
        expect( follow( 'Avengers: Secret Wars', ...days( 0, 3, typo ), ...days( 4, 5, change( 'Avengers: Secret Wars', '2028-02-18' ) ) ).date ).toBe( '2028-02-18' )
    } )

    test( 'takes a surprise release after a week, and stays open to a better date for a month', () => {
        // Day 0 is December 21, 2026
        const surprise = change( 'Ghost Rider', '2026-12-20' )

        expect( follow( 'Ghost Rider', ...days( 0, 6, surprise ) ).date ).toBe( '2028-07-28' )
        expect( follow( 'Ghost Rider', ...days( 0, 7, surprise ) ).date ).toBe( '2026-12-20' )
        // It was a slip after all
        expect( follow( 'Ghost Rider', ...days( 0, 30, surprise ), ...days( 31, 32, observed ) ).date ).toBe( '2028-07-28' )
        expect( follow( 'Ghost Rider', ...days( 0, 60, surprise ), ...days( 61, 90, observed ) ).date ).toBe( '2026-12-20' )
    } )

    test( 'takes the day of a month or year we were waiting for, also when it is over', () => {
        expect( follow( 'Zodiac', ...days( 400, 401, change( 'Zodiac', '2028-01-05' ) ) ).date ).toBe( '2028-01-05' )
        expect( follow( 'Daredevil: Born Again', ...days( 150, 151, observed.map( release => release.date === '2027-03' ? { ...release, date: '2027-03-10' } : release ) ) ) ).toBeDefined()
    } )

    test( 'never calls a postponed film released', () => {
        // Its day turns into a year before that day comes
        const postponed = change( 'Avengers: Secret Wars', '2027' )
        const row = follow( 'Avengers: Secret Wars', ...days( 300, 460, postponed ) )

        expect( row ).toMatchObject( { date: '2027-12-17', vagueDate: '2027' } )
        expect( isReleased( row, '2028-04-01' ) ).toBe( false )
        expect( getShownDate( row, '2028-04-01' ) ).toBe( '2027' )
        // And the real date still arrives
        expect( follow( 'Avengers: Secret Wars', ...days( 300, 460, postponed ), ...days( 461, 462, change( 'Avengers: Secret Wars', '2028-07-14' ) ) ).date ).toBe( '2028-07-14' )
    } )

    test( 'does not hold a date past its own day once the source took it back', () => {
        const season = ( date: string ) => observed.map( release => release.date === '2027-01-13' ? { ...release, date } : release )
        const get = ( releases: McuRelease[] ) => releases.find( release => release.title.startsWith( 'Your Friendly' ) && release.season === '2' ) as McuRelease
        const run = makeDailyRuns( decideMcuReleases, accepted )

        // January 5 to 13, 2027
        for ( const [ day ] of days( 15, 23, observed ) ) {
            run( day, season( '2027' ) )
        }

        const row = get( run( 24, season( '2027' ) ).data.releases )

        expect( getShownDate( row, '2027-01-12' ) ).toBe( '2027-01-13' )
        expect( getShownDate( row, '2027-01-13' ) ).toBe( '2027' )

        run( 60, season( '2027-06-02' ) )

        expect( get( run( 61, season( '2027-06-02' ) ).data.releases ).date ).toBe( '2027-06-02' )
    } )

    test( 'keeps a title out that was already out when its date was doubted', () => {
        const row = follow( 'Avengers: Doomsday', ...days( 12, 27, change( 'Avengers: Doomsday', '' ) ) )

        for ( const today of [ '2027-01-03', '2027-01-16', '2027-01-17', '2027-01-30' ] ) {
            expect( isReleased( row, today ) ).toBe( true )
            expect( getShownDate( row, today ) ).toBe( '2026-12-18' )
        }
    } )

    test( 'follows a slip to another month or year', () => {
        for ( const date of [ '2029', '2028-05' ] ) {
            expect( follow( 'Avengers: Secret Wars', ...days( 0, 1, change( 'Avengers: Secret Wars', date ) ) ).date ).toBe( date )
        }
    } )

    test( 'lets go of what the source drops, and of an invented title within days', () => {
        const run = makeDailyRuns( decideMcuReleases, accepted )
        const fake: McuRelease = { title: 'Howard the Duck Returns', type: 'film', date: '2029' }
        const without = observed.filter( release => release.title !== 'Zodiac' )

        run( 0, [ ...observed, fake ] )
        run( 1, [ ...observed, fake ] )

        const { releases } = run( 2, without ).data
        const [ zodiac, howard ] = [ find( releases, 'Zodiac' ), find( releases, fake.title ) ] as McuRelease[]

        expect( zodiac.missingSince ).toBe( '2026-12-23' )
        expect( [ '2027-01-05', '2027-01-06' ].map( today => isGoneRelease( zodiac, today ) ) ).toEqual( [ false, true ] )
        expect( [ '2026-12-24', '2026-12-25' ].map( today => isGoneRelease( howard, today ) ) ).toEqual( [ false, true ] )
        // Back at once when it was a slip
        expect( find( run( 30, observed ).data.releases, 'Zodiac' ) ).toEqual( find( observed, 'Zodiac' ) )
    } )

    test( 'follows a new name when the date moves with it, when a season is relabelled, and in either order', () => {
        const rename = ( from: string, fields: Partial<McuRelease>, season?: string ) => observed.map( release => release.title === from && ( !season || release.season === season ) ? { ...release, ...fields } : release )
        const get = ( ...steps: Array<[ number, McuRelease[] ]> ) => {
            const run = makeDailyRuns( decideMcuReleases, accepted )

            return steps.map( ( [ day, releases ] ) => run( day, releases ).data.releases ).at( -1 ) as McuRelease[]
        }

        const moved = rename( 'Black Panther III', { title: 'Black Panther: Kingdom of Wakanda', date: '2029-02-16' } )
        const panther = get( [ 0, moved ], [ 1, moved ] )

        expect( panther ).toHaveLength( observed.length )
        expect( find( panther, 'Black Panther: Kingdom of Wakanda' ) ).toMatchObject( { date: '2029-02-16', formerly: [ 'Black Panther III' ], datedSince: '2026-12-22' } )

        const relabelled = rename( 'Marvel Zombies', { season: '2' }, 'The Winter Soldier' )

        expect( get( [ 0, relabelled ], [ 1, relabelled ] ).filter( release => release.title === 'Marvel Zombies' ).map( release => release.season ) ).toEqual( [ '1', '2', 'The Fist of Khonshu', 'The Last Guardian' ] )

        // The new row is there for days before someone removes the old one
        const renamed = rename( 'Zodiac', { title: 'Marvel Zodiac' } )
        const both = [ ...observed, ...renamed.filter( release => release.title === 'Marvel Zodiac' ) ]

        expect( get( [ 0, both ], [ 1, both ], [ 3, renamed ] ).filter( release => /Zodiac/.test( release.title ) ) ).toMatchObject( [ { title: 'Marvel Zodiac', formerly: [ 'Zodiac' ] } ] )
        // A number is a sequel, not a new name
        const sequel = rename( 'Black Panther III', { title: 'Black Panther 4', date: '2030' } )

        expect( find( get( [ 0, sequel ], [ 1, sequel ] ), 'Black Panther 4' ) ).not.toHaveProperty( 'formerly' )
        // Another film that happens to come out in the same year
        const other = rename( 'Zodiac', { title: 'Nova', date: '2028' } )

        expect( find( get( [ 0, other ], [ 1, other ] ), 'Nova' ) ).not.toHaveProperty( 'formerly' )
    } )

    test( 'counts a row that is gone only once, so old ones do not add up to a refusal', () => {
        const run = makeDailyRuns( decideMcuReleases, accepted )

        for ( const [ day, count ] of [ [ 0, 8 ], [ 1, 16 ], [ 2, 24 ] ] ) {
            expect( run( day, observed.slice( count ) ).status ).toBe( 'updated' )
        }

        expect( run( 3, observed.slice( 24 ) ).status ).toBe( 'unchanged' )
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
