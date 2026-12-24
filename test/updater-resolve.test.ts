import { readFileSync } from 'node:fs'

import { describe, expect, test } from 'vitest'

import {
    checkedInCorrections,
    parseCorrections,
    pickDate,
    pickPageDate,
    type ReleaseCorrection,
} from '~/src/helpers/node/updater/corrections.ts'
import {
    getReleaseLabel,
    parseMcuReleases,
    type McuRelease,
} from '~/src/helpers/node/updater/mcu-releases.ts'
import { parseReleases } from '~/src/helpers/node/updater/release-record.ts'
import {
    getUpcoming,
    resolveReleases,
} from '~/src/helpers/node/updater/resolve-releases.ts'
import {
    applyReleases,
    catalogToListings,
    getCatalogUpcoming,
    getPhase,
    type CatalogRow,
} from '~/src/helpers/node/updater/timeline-catalog.ts'

// Saved copies, not the live files. Those change on their own, and these tests have to keep passing.
const rows: CatalogRow[] = JSON.parse( readFileSync( 'test/fixtures/timeline-catalog.json', 'utf8' ) )
const corrections = parseCorrections( JSON.parse( readFileSync( 'test/fixtures/release-corrections.json', 'utf8' ) ) )
const releases = parseMcuReleases( readFileSync( 'test/fixtures/wikipedia-mcu-outline.html', 'utf8' ) )

const snapshotDate = '2026-12-12'
const source = 'https://en.wikipedia.org/wiki/Outline_of_the_Marvel_Cinematic_Universe'

interface RunOptions {
    today?: string
    corrections?: ReleaseCorrection[]
    listings?: ReturnType<typeof catalogToListings>
    // Rows of the source to swap, by title and season
    change?: ( release: McuRelease ) => McuRelease
    add?: McuRelease[]
}

function run ( { today = '2026-12-22', change = release => release, add = [], ...options }: RunOptions = {} ) {
    const resolved = resolveReleases( {
        accepted: { source, license: 'CC BY-SA 4.0', acceptedAt: today, releases: [ ...releases.map( change ), ...add ] },
        listings: catalogToListings( rows ),
        listingsDate: snapshotDate,
        today,
        corrections,
        ...options,
    } )
    const catalog = applyReleases( rows, resolved.releases, snapshotDate )
    const upcoming = getUpcoming( resolved.releases )

    return {
        ...resolved,
        catalog,
        upcoming,
        labels: upcoming.map( release => `${ release.date || 'no date' } ${ getReleaseLabel( release ) }` ),
        find: ( id: string ) => resolved.releases.find( release => release.id === id ),
        findRow: ( slug: string ) => catalog.find( row => row.slug === slug ),
        // The same names, seasons and dates on the website as in the list
        isInStep: () => {
            const pick = ( { id, title, season = '', date }: { id: string, title: string, season?: string, date: string } ) => [ id, title, season, date ].join( ' | ' )

            expect( getCatalogUpcoming( catalog, today ).map( pick ).sort() ).toEqual( upcoming.map( pick ).sort() )
        },
    }
}

const swap = ( title: string, fields: Partial<McuRelease>, season?: string ) => ( release: McuRelease ) => release.title === title && release.season === season
    ? { ...release, ...fields }
    : release

const isAhead = ( { date }: McuRelease ) => date > '2026-12-31'

const correct = ( id: string, fields: Partial<ReleaseCorrection> ) => corrections.map( correction => correction.id === id
    ? { ...correction, ...fields }
    : correction )

describe( 'Resolved list', () => {
    test( 'joins the source, the corrections and our pages', () => {
        const { labels, notes } = run()

        expect( labels ).toEqual( [
            '2027-01-13 Your Friendly Neighborhood Spider-Man: Season 2',
            '2027-03 Daredevil: Born Again: Season 3',
            '2027-06-18 Spider-Man: Beyond the Spider-Verse',
            '2027-10 Marvel Zombies: The Winter Soldier',
            '2027-12-17 Avengers: Secret Wars',
            '2027 X-Men \'97: Season 3',
            '2028-05-05 X-Men',
            '2028-07-28 Ghost Rider',
            '2028-10 Marvel Zombies: The Fist of Khonshu',
            '2028-12-15 Black Panther 3',
            '2028 X-Men \'97: Season 4',
            '2028 Zodiac',
            '2029-10 Marvel Zombies: The Last Guardian',
            'no date Armor Wars',
        ] )
        expect( notes ).toEqual( [
            'Outdated correction for Ghost Rider: it says 2028, checked 2026-12-22. The source now says 2028-07-28.',
            'Left out, because it has no name yet: Untitled Nova film, Untitled Shang-Chi and the Legend of the Ten Rings sequel.',
            'Left out, because it has no date yet: Your Friendly Neighborhood Spider-Man: Season 3, Your Friendly Neighborhood Spider-Man: Season 4.',
        ] )
    } )

    test( 'knows every release by one stable name', () => {
        const { find } = run()

        expect( find( 'tv/138503/season-2' ) ).toMatchObject( {
            title: 'Your Friendly Neighborhood Spider-Man',
            season: '2',
            url: 'https://marvelorder.com/en/your-friendly-neighborhood-spider-man-138503',
            source,
        } )
        expect( find( 'tv/138505/the-winter-soldier' )?.season ).toBe( 'The Winter Soldier' )
        expect( find( 'movie/1293690' ) ).toMatchObject( { title: 'X-Men', source: 'https://au.variety.com/2026/film/news/x-men-release-date-marvel-reboot-39422/', checked: '2026-12-22' } )
        expect( find( 'movie/617127' )?.state ).toBe( 'shelved' )
    } )

    test( 'names a title without a page or TMDB number after itself, and only that changes once it has one', () => {
        const zodiac = run().find( 'title/zodiac' )

        expect( zodiac ).toMatchObject( { title: 'Zodiac', type: 'tv', date: '2028', state: 'upcoming' } )
        expect( zodiac ).not.toHaveProperty( 'url' )
        expect( zodiac ).not.toHaveProperty( 'season' )

        const listings = [ ...catalogToListings( rows ), { id: 999, title: 'Zodiac', slug: 'zodiac', original_language: 'en', tags: [ 'tv', 'company-420' ], first_air_date: '' } ]
        const paged = run( { listings } )

        expect( paged.find( 'title/zodiac' ) ).toBe( undefined )
        expect( paged.find( 'tv/999' ) ).toMatchObject( { title: 'Zodiac', date: '2028', url: 'https://marvelorder.com/en/zodiac-999' } )
        expect( paged.findRow( 'zodiac-999' )?.url ).toBe( 'https://marvelorder.com/en/zodiac-999' )
        // A correction can keep the first address
        const pinned: ReleaseCorrection = { id: 'tv/999', slug: 'zodiac', source: 'https://www.marvel.com/', checked: '2026-12-22' }

        expect( run( { listings, corrections: [ ...corrections, pinned ] } ).findRow( 'zodiac' ) ).toMatchObject( { tmdb: 'tv/999', source } )
    } )

    test( 'leaves a project without a name out until Marvel itself talks about it', () => {
        const announce = ( url: string ) => run( { corrections: [ ...corrections, { id: 'title/nova', date: '2029', source: url, checked: '2026-12-22' } ] } )

        expect( announce( 'https://www.marvel.com/articles/movies/nova' ).labels ).toContain( '2029 Untitled Nova film' )
        expect( announce( 'https://example.com/nova' ).labels.join() ).not.toContain( 'Nova' )
        expect( announce( 'https://www.marvel.com.example.com/nova' ).labels.join() ).not.toContain( 'Nova' )
    } )

    test( 'leaves out rumors and dates only TMDB has', () => {
        const rumor = run( { corrections: [ ...corrections, { id: 'title/zodiac', status: 'Rumored', source, checked: '2026-12-22' } ] } )
        const guess = run( { listings: [ ...catalogToListings( rows ), { id: 998, title: 'Doctor Strange: Time Runs Out', slug: 'x', original_language: 'en', tags: [ 'movie', 'company-420' ], release_date: '2027-02-12' } ] } )

        expect( rumor.labels.join() ).not.toContain( 'Zodiac' )
        expect( guess.labels ).toEqual( run().labels )
        expect( guess.notes.join( ' ' ) ).toContain( 'only TMDB has a date: Doctor Strange: Time Runs Out (2027-02-12)' )
    } )
} )

describe( 'Website catalog', () => {
    test( 'shows exactly what the list shows', () => {
        run().isInStep()
    } )

    test( 'stays in step through every kind of news', () => {
        const everyNews: RunOptions[] = [
            // A delay, a day instead of a year, a new season date, a new film
            { change: swap( 'Avengers: Secret Wars', { date: '2028-05-05' } ) },
            { change: swap( 'Zodiac', { date: '2028-02-09' }, '1' ) },
            { change: swap( 'Your Friendly Neighborhood Spider-Man', { date: '2028-01' }, '3' ) },
            { add: [ { title: 'Fantastic Four: World War Hulk', type: 'film', date: '2029-05-04' } ] },
            { add: [ { title: 'Wonder Man', season: '2', type: 'series', date: '2028-01' } ] },
            { add: [ { title: 'Zodiac', season: '2', type: 'series', date: '2029' } ] },
            // A first date for an undated film, and a date taken back
            { change: swap( 'Armor Wars', { date: '2029' } ) },
            { change: swap( 'Avengers: Secret Wars', { unconfirmedSince: '2026-12-01' } ) },
            // A new name, and a shelved film that returns
            { change: swap( 'Untitled X-Men film', { title: 'X-Men: The Reckoning', formerly: [ 'Untitled X-Men film' ], listedSince: '2026-12-20' } ) },
            // Delays of years, for most titles at once
            { change: release => isAhead( release ) ? { ...release, date: `${ Number( release.date.slice( 0, 4 ) ) + 3 }` } : release },
            // Gone for good, one and all
            { change: swap( 'Zodiac', { missingSince: '2026-12-01' }, '1' ) },
            { change: release => isAhead( release ) ? { ...release, missingSince: '2026-12-01' } : release },
            { add: [ { title: 'Blade', type: 'film', date: '2029-11-02' } ] },
            // Time passes
            { today: '2027-01-13' },
            { today: '2027-04-02' },
            { today: '2028-01-01' },
            { today: '2030-01-01' },
            // Corrections change
            { corrections: [] },
            { corrections: correct( 'movie/1030022', {} ).concat( { id: 'movie/1030022', date: '', status: 'Shelved', archived: true, source, checked: '2027-01-01' } ) },
            { corrections: correct( 'movie/911916', { date: '2027-03-05', checked: '2027-01-02' } ) },
        ]

        for ( const news of everyNews ) {
            run( news ).isInStep()
        }
    } )

    test( 'is the snapshot itself when there is nothing to add', () => {
        const { releases: current } = run()

        expect( applyReleases( rows, [], snapshotDate ) ).toBe( rows )
        // Already applied, so nothing is left to do
        const applied = applyReleases( rows, current, snapshotDate )

        expect( applyReleases( applied, current, snapshotDate ) ).toBe( applied )
    } )

    test( 'gives the same rows every time and leaves its input alone', () => {
        const before = JSON.stringify( rows )

        expect( JSON.stringify( run().catalog ) ).toBe( JSON.stringify( run().catalog ) )
        expect( JSON.stringify( rows ) ).toBe( before )
    } )

    test( 'never changes or drops a title that was already out', () => {
        const wasOut = rows.filter( row => row.date.length === 10 && row.date <= snapshotDate )
        const { catalog } = run( { change: release => release.date && release.date <= snapshotDate ? { ...release, date: '2030-01-01' } : release } )

        expect( wasOut.length ).toBeGreaterThan( 15 )
        expect( catalog.filter( row => wasOut.includes( row ) ) ).toEqual( wasOut )
    } )

    test( 'drops a title still to come once nothing speaks for it', () => {
        const withoutSeasons = corrections.filter( correction => correction.id !== 'tv/138502' )
        const { catalog } = run( { corrections: withoutSeasons } )

        expect( rows.filter( row => !catalog.some( other => other.slug === row.slug ) ).map( row => row.slug ) )
            .toEqual( [ 'x-men-97-138502-season-3', 'x-men-97-138502-season-4' ] )
    } )

    test( 'keeps the page, logo and address of a title through a delay of years', () => {
        const slugs: Record<string, string> = {
            'Avengers: Secret Wars': 'avengers-secret-wars-1003598',
            'Untitled X-Men film': 'x-men-1293690',
            'Ghost Rider': 'ghost-rider-1738010',
            'Black Panther III': 'black-panther-3-1386618',
        }
        const { findRow, isInStep } = run( { change: release => slugs[ release.title ] ? { ...release, date: '2031-05-02', datedSince: '2026-12-23' } : release } )

        for ( const slug of Object.values( slugs ) ) {
            const before = rows.find( row => row.slug === slug )

            expect( findRow( slug ) ).toMatchObject( { title: before?.title, logo: before?.logo, tmdb: before?.tmdb, date: '2031-05-02' } )
        }

        isInStep()
    } )

    test( 'keeps the page of a film that got a new name and then a new date', () => {
        const { find, findRow, labels } = run( { change: swap( 'Black Panther III', {
            title: 'Black Panther: Kingdom of Wakanda', formerly: [ 'Black Panther III' ], date: '2029-02-16', listedSince: '2026-12-25', datedSince: '2027-01-26',
        } ), today: '2027-02-01' } )

        expect( find( 'movie/1386618' )?.title ).toBe( 'Black Panther: Kingdom of Wakanda' )
        expect( findRow( 'black-panther-3-1386618' ) ).toMatchObject( { title: 'Black Panther: Kingdom of Wakanda', date: '2029-02-16' } )
        expect( labels.filter( label => label.includes( 'Panther' ) ) ).toEqual( [ '2029-02-16 Black Panther: Kingdom of Wakanda' ] )
    } )

    test( 'lists a title the source dropped for two weeks, and then only if someone checked it since', () => {
        const change = swap( 'Black Panther III', { missingSince: '2027-01-01' } )
        const getPanther = ( options: RunOptions ) => run( { change, ...options } ).labels.filter( label => label.includes( 'Panther' ) )

        expect( getPanther( { today: '2027-01-10' } ) ).toEqual( [ '2028-12-15 Black Panther 3' ] )
        // The correction for this film is from before that
        expect( getPanther( { today: '2027-01-15' } ) ).toEqual( [] )
        expect( getPanther( { today: '2027-01-15', corrections: correct( 'movie/1386618', { checked: '2027-01-14' } ) } ) ).toEqual( [ '2028-12-15 Black Panther 3' ] )
        expect( run( { change, today: '2027-01-15' } ).notes.join( ' ' ) ).toContain( 'the source no longer lists it: Black Panther III' )
    } )

    test( 'leaves out a name without a letter for its address, and nothing else', () => {
        const names = [ '日本語タイトル', '!!!', '- - -' ]
        const odd = run( { add: names.map( title => ( { title, type: 'film', date: '2029' } ) ) } )

        expect( odd.labels ).toEqual( run().labels )
        expect( odd.notes.join( ' ' ) ).toContain( names.join( ', ' ) )
        expect( () => parseReleases( odd.releases ) ).not.toThrow()
        expect( run( { add: [ { title: 'Zodiac', season: '日本語', type: 'series', date: '2029' } ] } ).findRow( 'zodiac' ) ).toMatchObject( { title: 'Zodiac', date: '2028' } )
    } )

    test( 'gives the day to a title the snapshot only had a year for, also when it is already out', () => {
        const late = rows.map( row => row.slug === 'visionquest-213375' ? { ...row, date: '2026' } : row )
        const { releases: current } = run( { listings: catalogToListings( late ) } )

        expect( applyReleases( late, current, snapshotDate ).find( row => row.slug === 'visionquest-213375' )?.date ).toBe( '2026-10-13' )
    } )

    test( 'keeps unique addresses and the order of the timeline', () => {
        const { catalog } = run()

        expect( new Set( catalog.map( row => row.slug ) ).size ).toBe( catalog.length )
        expect( catalog.slice( -10 ).map( row => [ row.date, row.phase, row.slug ] ) ).toEqual( [
            [ '2027-12-17', 6, 'avengers-secret-wars-1003598' ],
            [ '2028', 8, 'x-men-97-138502-season-4' ],
            [ '2028', 8, 'zodiac' ],
            [ '2028-05-05', 8, 'x-men-1293690' ],
            [ '2028-07-28', 8, 'ghost-rider-1738010' ],
            [ '2028-10', 8, 'marvel-zombies-138505-the-fist-of-khonshu' ],
            [ '2028-12-15', 8, 'black-panther-3-1386618' ],
            [ '2029-10', 8, 'marvel-zombies-138505-the-last-guardian' ],
            [ '', 7, 'armor-wars-1030022' ],
            [ '', 7, 'blade-617127' ],
        ] )
    } )

    test( 'gives a new season the art and details of its show, but not its trailer', () => {
        const { catalog, findRow } = run()
        const show = catalog.find( row => row.slug === 'daredevil-born-again-202555-season-2' )
        const season = findRow( 'daredevil-born-again-202555-season-3' )

        expect( season ).toMatchObject( {
            tmdb: 'tv/202555',
            title: 'Daredevil: Born Again',
            season: 'Season 3',
            date: '2027-03',
            phase: 6,
            logo: show?.logo,
            tile: show?.tile,
            backdrop: show?.backdrop,
            url: show?.url,
            description: show?.description,
        } )
        expect( show ).toHaveProperty( 'trailer' )
        expect( season ).not.toHaveProperty( 'trailer' )
    } )

    test( 'keeps the address of a first season when a second one is announced', () => {
        const { findRow } = run( { add: [ { title: 'Zodiac', season: '2', type: 'series', date: '2029' } ] } )

        expect( findRow( 'zodiac' )?.season ).toBe( 'Season 1' )
        expect( findRow( 'zodiac-season-2' )?.season ).toBe( 'Season 2' )
    } )

    test( 'gives a new title everything the pages need', () => {
        expect( run().findRow( 'zodiac' ) ).toEqual( {
            tmdb: 'title/zodiac',
            title: 'Zodiac',
            type: 'tv',
            date: '2028',
            phase: 8,
            mcu: true,
            url: source,
            source,
            logo: '',
            description: '',
            slug: 'zodiac',
        } )
    } )

    test( 'drops the label of an old window when the day is known', () => {
        const { findRow } = run()

        expect( rows.find( row => row.slug === 'ghost-rider-1738010' )?.status ).toBe( '2028 window' )
        expect( findRow( 'ghost-rider-1738010' ) ).toMatchObject( { date: '2028-07-28', source } )
        expect( findRow( 'ghost-rider-1738010' ) ).not.toHaveProperty( 'status' )
    } )

    test( 'keeps a title after its release day, when the list lets it go', () => {
        const { labels, findRow } = run( { today: '2027-01-13' } )

        expect( labels.join() ).not.toContain( 'Your Friendly Neighborhood Spider-Man: Season 2' )
        expect( findRow( 'your-friendly-neighborhood-spider-man-138503-season-2' )?.date ).toBe( '2027-01-13' )
    } )

    test( 'takes films from other studios from our pages, and keeps them after their release', () => {
        const [ row ] = rows.filter( row => row.slug === 'spider-man-beyond-the-spider-verse-911916' )
        const film = { ...row, tmdb: 'movie/997', title: 'A Sony Film', date: '2027-02-05', slug: 'a-sony-film-997', url: 'https://marvelorder.com/en/a-sony-film-997' }
        const catalog = [ ...rows, film ]
        const runOn = ( today: string ) => run( { today, listings: catalogToListings( catalog ) } )

        expect( runOn( '2026-12-22' ).labels ).toContain( '2027-02-05 A Sony Film' )
        expect( runOn( '2027-02-05' ).labels ).not.toContain( '2027-02-05 A Sony Film' )
        expect( applyReleases( catalog, runOn( '2027-02-05' ).releases, snapshotDate ) ).toContain( film )
    } )

    test( 'puts titles in the phase their date falls in', () => {
        expect( [ '1998-08-21', '2008-05-02', '2013-05-03', '2016-05-06', '2021-01-15', '2023-02-17', '2025-07-25', '2027', '2028', '2029-10', '' ].map( getPhase ) )
            .toEqual( [ 0, 1, 2, 3, 4, 5, 6, 6, 8, 8, 7 ] )
    } )
} )

describe( 'Corrections', () => {
    test( 'in the repository are complete and usable', () => {
        expect( checkedInCorrections.length ).toBeGreaterThan( 0 )
        expect( checkedInCorrections.every( correction => correction.source.startsWith( 'https://' ) && correction.checked.length === 10 ) ).toBe( true )
        // One that is dated ahead does not count until then
        expect( checkedInCorrections.filter( correction => Date.parse( correction.checked ) > Date.now() + 24 * 60 * 60 * 1000 ) ).toEqual( [] )
    } )

    test( 'are refused when one is broken', () => {
        const good = { id: 'movie/1', date: '2028', source: 'https://www.marvel.com/', checked: '2026-12-22' }
        const read = ( ...list: unknown[] ) => () => parseCorrections( { corrections: list } )

        expect( read( good ) ).not.toThrowError()
        expect( () => parseCorrections( [ good ] ) ).toThrowError( 'no list' )
        expect( read( { ...good, checked: undefined } ) ).toThrowError( 'checked' )
        expect( read( { id: 'movie/1', source: good.source } ) ).toThrowError( 'has no checked' )
        expect( read( { ...good, date: 'soon' } ) ).toThrowError( 'date' )
        expect( read( { ...good, source: 'javascript:alert(1)' } ) ).toThrowError( 'source' )
        expect( read( { ...good, title: '<b>Blade</b>' } ) ).toThrowError( 'title' )
        expect( read( { ...good, dtae: '2028' } ) ).toThrowError( 'dtae' )
        expect( read( good, good ) ).toThrowError( 'twice' )
        expect( read( null ) ).toThrowError( 'has no id' )
    } )

    test( 'win over silence, less exact dates, a date they replace and whatever the source had when they were checked', () => {
        const checked = '2026-12-22'
        const pick = ( sourceDate: string, date: string, datedSince?: string, replaces?: string ) => {
            const picked = pickDate( sourceDate, { date, replaces, checked }, datedSince )

            expect( picked.date ).toBe( picked.isCorrected ? date : sourceDate )

            return picked.isCorrected
        }
        const [ before, later ] = [ '2026-12-22', '2026-12-23' ]

        expect( pick( '', '2027', later ) ).toBe( true )
        expect( pick( '2028-05-05', '2028-05-05', later ) ).toBe( true )
        expect( pick( '2028', '2028-05-05', before ) ).toBe( true )
        expect( pick( '2028-05-12', '2028-05-05', later, '2028-05-12' ) ).toBe( true )
        expect( pick( '2028-05-12', '2028-05-05', before ) ).toBe( true )
        expect( pick( '2027-03', '2027-04-13' ) ).toBe( true )
        expect( pick( '2029-03-02', '', before ) ).toBe( true )
        // More exact, or news. The source may have dropped the day we know.
        expect( pick( '2028-07-28', '2028', before ) ).toBe( false )
        expect( pick( '2028', '2028-05-05', later ) ).toBe( false )
        expect( pick( '2028-07-28', '2028', later, '2028-07-28' ) ).toBe( true )
        expect( pick( '2028-05-12', '2028-05-05', later ) ).toBe( false )
        expect( pick( '2028-06-02', '2028-05-05', later, '2028-05-12' ) ).toBe( false )
        expect( pick( '2029-03-02', '', later ) ).toBe( false )
    } )

    test( 'work the way the README says: a source, the day it was checked, and the right name or date', () => {
        const checked = '2026-12-24'
        const fix = ( correction: Partial<ReleaseCorrection> & { id: string } ) => run( { today: checked, corrections: [ ...corrections, { source, checked, ...correction } ] } )

        // Another month, a day in the same month, another name, and a TMDB number none of our pages has
        expect( fix( { id: 'tv/202555', season: '3', date: '2027-04-13' } ).labels ).toContain( '2027-04-13 Daredevil: Born Again: Season 3' )
        expect( fix( { id: 'tv/202555', season: '3', date: '2027-03-16' } ).labels ).toContain( '2027-03-16 Daredevil: Born Again: Season 3' )
        expect( fix( { id: 'title/zodiac', title: 'Zodiac: Secret War' } ).labels ).toContain( '2028 Zodiac: Secret War' )
        expect( fix( { id: 'tv/424242', title: 'Zodiac', date: '2028-09' } ).labels.filter( label => label.includes( 'Zodiac' ) ) ).toEqual( [ '2028-09 Zodiac' ] )
        fix( { id: 'title/zodiac', title: 'Zodiac: Secret War' } ).isInStep()
    } )

    test( 'give way to a name or date the source takes up later, and say so', () => {
        const later = run( {
            today: '2027-02-01',
            change: swap( 'Zodiac', { date: '2029', listedSince: '2027-01-20', datedSince: '2027-01-20' }, '1' ),
            corrections: [ ...corrections, { id: 'title/zodiac', title: 'Zodiac: Secret War', date: '2028-09-14', source, checked: '2027-01-02' } ],
        } )

        expect( later.labels ).toContain( '2029 Zodiac' )
        expect( later.notes ).toContain( 'Outdated correction for Zodiac: it says 2028-09-14, checked 2027-01-02. The source now says 2029.' )
        expect( later.notes ).toContain( 'Outdated correction for Zodiac: it says "Zodiac: Secret War", checked 2027-01-02. The source uses this name since 2027-01-20.' )
        // A slip in the year of the check would make it win for years
        expect( run( { corrections: [ ...corrections, { id: 'title/zodiac', date: '2028-09-14', source, checked: '2036-12-22' } ] } ).labels ).toContain( '2028 Zodiac' )
    } )

    test( 'on title pages keep the U.S. day, and give way to a day in their window or a postponement', () => {
        const pick = ( pageDate: string, date: string, checked = '2026-12-22' ) => pickPageDate( pageDate, { date, checked } )

        expect( pick( '2027-12-16', '2027-12-17' ) ).toBe( '2027-12-17' )
        expect( pick( '2026-04-29', '2027-12-17' ) ).toBe( '2027-12-17' )
        expect( pick( '', '2027-12-17' ) ).toBe( '2027-12-17' )
        expect( pick( '2028-07-26', '2028' ) ).toBe( '2028-07-26' )
        expect( pick( '2028-06-02', '2027-06-18' ) ).toBe( '2028-06-02' )
        // Checked after it came out
        expect( pick( '2024-01-01', '2020-08-28' ) ).toBe( '2020-08-28' )
        expect( pick( '2029-01-01', '' ) ).toBe( '' )
    } )

    test( 'say so when the source has moved on, and stop holding the title back', () => {
        const { find, findRow, notes } = run( { change: swap( 'Untitled X-Men film', { date: '2028-11-03', datedSince: '2026-12-23' } ) } )

        expect( notes ).toContain( 'Outdated correction for X-Men: it says 2028-05-05, checked 2026-12-22. The source now says 2028-11-03.' )
        // The name still holds, the label and text do not
        expect( find( 'movie/1293690' ) ).toMatchObject( { title: 'X-Men', date: '2028-11-03', source } )
        expect( find( 'movie/1293690' ) ).not.toHaveProperty( 'status' )
        expect( findRow( 'x-men-1293690' ) ).toMatchObject( { date: '2028-11-03', source } )
    } )

    test( 'can correct a title without a TMDB number', () => {
        const { labels } = run( { corrections: [ ...corrections, { id: 'title/zodiac', date: '2028-03', source, checked: '2026-12-22' } ] } )

        expect( labels ).toContain( '2028-03 Zodiac' )
    } )

    test( 'do not bring back a date the source took back, unless they are newer', () => {
        const change = swap( 'Avengers: Secret Wars', { unconfirmedSince: '2026-12-01' } )

        expect( run( { change } ).labels ).toContain( 'no date Avengers: Secret Wars' )
        // It still gives a year
        expect( run( { change: swap( 'Avengers: Secret Wars', { unconfirmedSince: '2026-12-01', vagueDate: '2027' } ) } ).labels ).toContain( '2027 Avengers: Secret Wars' )
        expect( run( { change, today: '2026-12-10' } ).labels ).toContain( '2027-12-17 Avengers: Secret Wars' )
        expect( run( { change, corrections: correct( 'movie/1003598', { checked: '2026-12-20' } ) } ).labels ).toContain( '2027-12-17 Avengers: Secret Wars' )
    } )

    test( 'follow a film to its new name', () => {
        const { find, findRow, notes, catalog } = run( { change: swap( 'Untitled X-Men film', { title: 'X-Men: The Reckoning', formerly: [ 'Untitled X-Men film' ], listedSince: '2026-12-23' } ) } )

        expect( find( 'movie/1293690' ) ).toMatchObject( { title: 'X-Men: The Reckoning', date: '2028-05-05' } )
        expect( findRow( 'x-men-1293690' )?.title ).toBe( 'X-Men: The Reckoning' )
        expect( catalog.filter( row => row.date === '2028-05-05' ) ).toHaveLength( 1 )
        expect( notes ).toContain( 'Outdated correction for X-Men: The Reckoning: it says "X-Men", checked 2026-12-22. The source uses this name since 2026-12-23.' )
    } )
} )
