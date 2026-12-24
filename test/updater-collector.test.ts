import {
    readFileSync,
    writeFileSync,
} from 'node:fs'

import { describe, expect, test } from 'vitest'

import {
    collect,
    compareSides,
    correctionsURL,
    type CollectorRun,
} from '~/preview/updater/collect.ts'
import { parseCorrections } from '~/src/helpers/node/updater/corrections.ts'
import { parseDisneyOrder } from '~/src/helpers/node/updater/disney-order.ts'
import { parseMcuReleases } from '~/src/helpers/node/updater/mcu-releases.ts'
import {
    makePublicFeed,
    parseFeed,
    type ReleaseRecord,
} from '~/src/helpers/node/updater/release-record.ts'
import {
    applyReleases,
    type CatalogRow,
} from '~/src/helpers/node/updater/timeline-catalog.ts'

const read = ( name: string ) => readFileSync( `test/fixtures/${ name }`, 'utf8' )

const outline = read( 'wikipedia-mcu-outline.html' )
const order = read( 'wikipedia-disney-order.html' )
const correctionsFile = JSON.parse( read( 'release-corrections.json' ) )
const rows: CatalogRow[] = JSON.parse( read( 'timeline-catalog.json' ) )

const snapshotDate = '2026-12-12'
const license = 'CC BY-SA 4.0'
const acceptedAt = '2026-12-22'

const seed = {
    mcuReleases: { source: 'https://en.wikipedia.org/wiki/Outline_of_the_Marvel_Cinematic_Universe', license, acceptedAt, releases: parseMcuReleases( outline ) },
    disneyOrder: { source: 'https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe_timeline', license, acceptedAt, entries: parseDisneyOrder( order ) },
    corrections: parseCorrections( correctionsFile ),
    memory: { checkedAt: acceptedAt, failingSince: {}, candidates: {} },
}

interface World {
    outline?: string
    order?: string
    corrections?: unknown
}

function makeFetcher ( world: World ) {
    return async ( url: string ) => {
        if ( url === correctionsURL ) {
            return Response.json( world.corrections ?? correctionsFile )
        }

        const isOutline = new URL( url ).searchParams.get( 'page' )?.startsWith( 'Outline' )
        const text = isOutline ? world.outline ?? outline : world.order ?? order

        // 403 is final, so the test does not sit through retries
        return text ? Response.json( { parse: { text } } ) : new Response( '', { status: 403 } )
    }
}

function run ( stored: string | null, hour: number, world: World = {} ) {
    return collect( {
        stored,
        seed,
        rows,
        snapshotDate,
        now: new Date( Date.parse( '2026-12-23T01:41:00.000Z' ) + hour * 60 * 60 * 1000 ),
        fetcher: makeFetcher( world ),
    } )
}

// One run after another, the way KV keeps the record between them
async function runAll ( steps: Array<[ number, World? ]>, stored: string | null = null ) {
    const runs: CollectorRun[] = []

    for ( const [ hour, world ] of steps ) {
        const result = await run( stored, hour, world )

        if ( result.write ) {
            stored = JSON.stringify( result.record )
        }

        runs.push( result )
    }

    return { runs, stored: stored as string, writes: runs.map( ( { write } ) => write ) }
}

const find = ( record: ReleaseRecord, id: string ) => record.releases.find( release => release.id === id )
const statuses = ( { reports }: CollectorRun ) => reports.map( report => report.status )

const isInStep = ( { releases, checkedAt }: ReleaseRecord ) => {
    expect( compareSides( releases, rows, snapshotDate, checkedAt.slice( 0, 10 ) ) ).toEqual( { onlyInList: [], onlyOnSite: [] } )
}

const movedOutline = outline.replaceAll( '2027-12-17', '2028-02-18' )

const addSeries = ( title: string, season: string, date: string ) => {
    const marker = '<th scope="row"'
    const table = outline.indexOf( 'Zodiac' )
    const start = outline.lastIndexOf( '<tr', table )

    expect( outline.indexOf( marker, start ) ).toBeLessThan( table )

    return `${ outline.slice( 0, start ) }<tr><th scope="row">${ title }</th><td>${ season }</td><td><span class="dtstart">${ date }</span></td></tr>${ outline.slice( start ) }`
}

describe( 'Updater run', () => {
    test( 'starts an empty namespace from the checked-in data', async () => {
        const { record, write, reports, problems } = await run( null, 0 )

        expect( write ).toBe( 'first' )
        expect( problems ).toEqual( [] )
        expect( reports.map( report => report.status ) ).toEqual( [ 'unchanged', 'unchanged', 'unchanged' ] )
        expect( record.accepted.mcuReleases ).toEqual( seed.mcuReleases )
        expect( record.sources.map( source => source.checkedAt ) ).toEqual( new Array( 3 ).fill( '2026-12-23T01:41:00.000Z' ) )
        expect( find( record, 'movie/1738010' )?.date ).toBe( '2028-07-28' )
        isInStep( record )
    } )

    test( 'writes again only for news or when a check is due', async () => {
        const { writes, runs } = await runAll( [ [ 0 ], [ 6 ], [ 12 ], [ 18 ], [ 24 ] ] )

        expect( writes ).toEqual( [ 'first', undefined, 'due', undefined, 'due' ] )
        expect( new Set( runs.map( ( { record } ) => record.changedAt ) ).size ).toBe( 1 )
    } )

    test( 'moves a date once it has held for most of a day', async () => {
        const world = { outline: movedOutline }
        const { runs, writes } = await runAll( [ [ 0 ], [ 6, world ], [ 12, world ], [ 24, world ], [ 30, world ] ] )
        const dates = runs.map( ( { record } ) => find( record, 'movie/1003598' )?.date )

        expect( dates ).toEqual( [ '2027-12-17', '2027-12-17', '2027-12-17', '2027-12-17', '2028-02-18' ] )
        // The second run already writes, to remember when it first saw the new date
        expect( writes ).toEqual( [ 'first', 'changed', undefined, 'due', 'changed' ] )
        expect( runs[ 4 ].record.changedAt ).toBe( runs[ 4 ].record.checkedAt )
        runs.forEach( ( { record } ) => isInStep( record ) )
    } )

    test( 'adds a season and a title the snapshot has never heard of', async () => {
        const world = { outline: addSeries( 'Zodiac: Origins', '1', '2029-05' ).replaceAll( '2027-01-13', '2027-01-20' ) }
        const { runs } = await runAll( [ [ 0 ], [ 6, world ], [ 30, world ] ] )
        const { record } = runs[ 2 ]

        expect( find( record, 'title/zodiac-origins' ) ).toMatchObject( { title: 'Zodiac: Origins', type: 'tv', date: '2029-05', state: 'upcoming' } )
        expect( find( record, 'tv/138503/season-2' )?.date ).toBe( '2027-01-20' )
        isInStep( record )

        const catalog = applyReleases( rows, record.releases, snapshotDate )

        expect( catalog.find( row => row.slug === 'zodiac-origins' ) ).toMatchObject( { phase: 8, logo: '', mcu: true } )
    } )

    test( 'keeps the last good data when a source fails, and says since when', async () => {
        const down = { outline: '' }
        const { runs, writes } = await runAll( [ [ 0 ], [ 6, down ], [ 30, down ], [ 36 ] ] )
        const [ first, failing, stillFailing, back ] = runs

        expect( statuses( failing ) ).toEqual( [ 'refused', 'unchanged', 'unchanged' ] )
        expect( writes ).toEqual( [ 'first', 'changed', 'due', 'changed' ] )
        expect( failing.record.releases ).toEqual( first.record.releases )
        expect( failing.record.sources[ 0 ] ).toMatchObject( {
            id: 'mcu-releases',
            checkedAt: first.record.checkedAt,
            failingSince: '2026-12-23',
            problem: 'Kept what we had: Wikipedia answered HTTP 403.',
        } )
        expect( stillFailing.record.sources[ 0 ] ).toMatchObject( { checkedAt: first.record.checkedAt, failingSince: '2026-12-23' } )
        expect( stillFailing.record.sources[ 1 ].checkedAt ).toBe( stillFailing.record.checkedAt )
        expect( back.record.sources[ 0 ] ).not.toHaveProperty( 'failingSince' )
    } )

    test( 'refuses a page that lost most of its rows', async () => {
        const [ , { record, reports } ] = ( await runAll( [ [ 0 ], [ 6, { outline: outline.slice( 0, outline.length / 3 ) } ] ] ) ).runs

        expect( reports[ 0 ].status ).toBe( 'refused' )
        expect( record.accepted.mcuReleases ).toEqual( seed.mcuReleases )
    } )

    test( 'takes a merged correction at the next run, and keeps the last good copy', async () => {
        const corrected = {
            corrections: [ ...correctionsFile.corrections, {
                id: 'title/zodiac',
                date: '2028-09-14',
                source: 'https://www.marvel.com/articles/tv-shows/zodiac',
                checked: '2026-12-23',
            } ],
        }
        const { runs } = await runAll( [
            [ 0 ],
            [ 6, { corrections: corrected } ],
            [ 12, { corrections: { corrections: [ { id: 'title/zodiac', date: 'soon' } ] } } ],
            [ 18, { corrections: '<html>' } ],
            [ 24, { corrections: corrected } ],
        ] )

        expect( runs.map( ( { record } ) => find( record, 'title/zodiac' )?.date ) ).toEqual( [ '2028', '2028-09-14', '2028-09-14', '2028-09-14', '2028-09-14' ] )
        expect( runs.map( ( { reports } ) => reports[ 2 ].status ) ).toEqual( [ 'unchanged', 'updated', 'refused', 'refused', 'unchanged' ] )
        expect( runs[ 3 ].record.sources[ 2 ] ).toMatchObject( { id: 'corrections', failingSince: '2026-12-23' } )
        runs.forEach( ( { record } ) => isInStep( record ) )
    } )

    test( 'repairs a damaged record from the parts that are still good', async () => {
        const world = { outline: movedOutline }
        const { stored } = await runAll( [ [ 0 ], [ 6, world ], [ 30, world ] ] )
        const damaged = { ...JSON.parse( stored ), releases: [ { id: 'movie/1', title: '<script>' } ] }
        const { record, write, problems } = await run( JSON.stringify( damaged ), 36, world )

        expect( write ).toBe( 'repaired' )
        expect( problems.join() ).toContain( 'releases 1 has a title that cannot be used' )
        // Not back to the date in the checked-in data
        expect( find( record, 'movie/1003598' )?.date ).toBe( '2028-02-18' )

        for ( const broken of [ '', '{"version":1', 'null', '[]', '{"version":1}' ] ) {
            const repaired = await run( broken, 36 )

            expect( repaired.write ).toBe( 'repaired' )
            expect( repaired.record.accepted ).toEqual( { mcuReleases: seed.mcuReleases, disneyOrder: seed.disneyOrder } )
        }
    } )

    test( 'does not swap the list for one that lost many upcoming titles', async () => {
        const { stored } = await runAll( [ [ 0 ] ] )
        const record: ReleaseRecord = JSON.parse( stored )
        const extra = Array.from( { length: 8 }, ( _item, index ) => ( { ...record.releases[ 0 ], id: `movie/${ index + 1 }`, title: `Lost ${ index }`, date: '2029', state: 'upcoming' as const } ) )
        const before = { ...record, releases: [ ...record.releases, ...extra ] }
        const next = await run( JSON.stringify( before ), 6 )

        expect( next.record.releases ).toEqual( before.releases )
        expect( next.record.notes.join() ).toContain( 'Kept the last list, because the new one lost 8 of 22 upcoming titles: Lost 0, Lost 1' )

        // Not for good. When it looks the same for a week, it is true.
        const { runs } = await runAll( [ [ 30 ], [ 150 ], [ 175 ], [ 181 ] ], JSON.stringify( next.record ) )

        expect( runs.map( run => run.record.releases.length === record.releases.length ) ).toEqual( [ false, false, true, true ] )
        expect( runs[ 3 ].record.memory.candidates ).toEqual( {} )
        expect( runs[ 3 ].record.notes.join() ).not.toContain( 'Kept the last list' )
    } )

    test( 'keeps every title in both places through a delay of years', async () => {
        const dates = { '2027-12-17': '2029-05-04', '2028-05-05': '2030-05-03', '2028-07-28': '2030-07-26', '2028-12-15': '2031-02-14' }
        const world = { outline: Object.entries( dates ).reduce( ( text, [ from, to ] ) => text.replaceAll( from, to ), outline ) }
        const { runs } = await runAll( [ [ 0 ], [ 6, world ], [ 30, world ] ] )
        const { record, problems } = runs[ 2 ]
        const ids = [ 'movie/1003598', 'movie/1293690', 'movie/1738010', 'movie/1386618' ]

        expect( problems ).toEqual( [] )
        expect( ids.map( id => find( record, id )?.date ) ).toEqual( Object.values( dates ) )
        isInStep( record )
    } )

    test( 'gets a title back after a slip that said it was long out', async () => {
        const slip = { outline: outline.replaceAll( '2027-12-17', '2017-12-17' ) }
        const { runs } = await runAll( [ [ 0 ], [ 6, slip ], [ 30, slip ], [ 24 * 20, slip ], [ 24 * 20 + 6 ] ] )

        // It says nothing about the date while that cannot be right, and never that it is out
        expect( runs.map( ( { record } ) => find( record, 'movie/1003598' )?.date ) ).toEqual( [ '2027-12-17', '2027-12-17', '2027-12-17', '', '2027-12-17' ] )
        runs.forEach( ( { record } ) => isInStep( record ) )
        // The titles whose day came by then are out. The rest of the list did not move.
        expect( find( runs[ 4 ].record, 'movie/1003598' )?.state ).toBe( 'upcoming' )
    } )

    test( 'goes on when a page lists a title without a name we can use', async () => {
        const world = { outline: addSeries( '日本語タイトル', '1', '2029' ) }
        const { runs } = await runAll( [ [ 0 ], [ 6, world ], [ 30, world ] ] )

        expect( runs[ 2 ].record.notes.join() ).toContain( 'its name has no letter we can use: 日本語タイトル' )
        expect( runs[ 2 ].record.releases ).toEqual( runs[ 0 ].record.releases )
    } )
} )

describe( 'Public feed', () => {
    test( 'holds everything but the memory, and passes the same check', async () => {
        const { record } = await run( null, 0 )
        const feed = makePublicFeed( record )

        expect( Object.keys( feed ) ).toEqual( [ 'version', 'checkedAt', 'changedAt', 'sources', 'releases', 'accepted', 'notes' ] )
        expect( parseFeed( JSON.parse( JSON.stringify( feed ) ) ) ).toEqual( feed )
    } )

    test( 'is refused when anything in it is off', async () => {
        const { record } = await run( null, 0 )
        const [ release ] = record.releases
        const withRelease = ( fields: object ) => ( { ...record, releases: [ { ...release, ...fields } ] } )

        for ( const bad of [
            null,
            { ...record, version: 2 },
            { ...record, checkedAt: 'yesterday' },
            { ...record, releases: [] },
            { ...record, releases: [ release, release ] },
            { ...record, accepted: { ...record.accepted, disneyOrder: null } },
            withRelease( { title: '<b>Thor</b>' } ),
            withRelease( { title: '' } ),
            withRelease( { date: '2028-13' } ),
            withRelease( { source: 'javascript:alert(1)' } ),
            withRelease( { url: 'https://example.com/en/thor-1' } ),
            withRelease( { slug: '../x' } ),
            withRelease( { id: 'movie/x' } ),
        ] ) {
            expect( () => parseFeed( bad ) ).toThrow()
        }
    } )
} )

// preview/mount/check.mjs runs in Node and reads this file, because Node cannot load the updater.
// To renew it: UPDATE_RECORD=1 bun test test/updater-collector.test.ts
test( 'The saved record is what the updater writes', async () => {
    const path = 'test/fixtures/release-record.json'
    const { record } = await run( null, 0 )

    if ( process.env.UPDATE_RECORD ) {
        writeFileSync( path, `${ JSON.stringify( record, null, 4 ) }\n` )
    }

    expect( record ).toEqual( JSON.parse( readFileSync( path, 'utf8' ) ) )
} )
