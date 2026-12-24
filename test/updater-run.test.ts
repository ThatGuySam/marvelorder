import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import fs from 'fs-extra'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'

import snapshot from '~/preview/snapshot.json' with { type: 'json' }
import { resolveHomepageListings } from '~/src/helpers/node/homepage-listings.ts'
import { getAllListings } from '~/src/helpers/node/listing-files.ts'
import { normalizeTitleForTimelineMatch } from '~/src/helpers/node/timeline-matcher.ts'
import {
    compareUpcoming,
    readCatalog,
    readUpcomingList,
} from '~/src/helpers/node/updater/compare-upcoming.ts'
import type { FetchLike } from '~/src/helpers/node/updater/fetch-source.ts'
import { parseMcuReleases } from '~/src/helpers/node/updater/mcu-releases.ts'
import { releaseFeedUrl } from '~/src/helpers/node/updater/release-feed.ts'
import {
    makePublicFeed,
    type ReleaseFeed,
} from '~/src/helpers/node/updater/release-record.ts'
import { resolveReleases } from '~/src/helpers/node/updater/resolve-releases.ts'
import { runUpdate } from '~/src/helpers/node/updater/run-update.ts'
import { makeUpdateSummary, makeWarnings } from '~/src/helpers/node/updater/summary.ts'
import { applyReleases } from '~/src/helpers/node/updater/timeline-catalog.ts'

// Runs the whole command on a copy of our title pages, with saved pages in place of the network

const repoRoot = process.cwd()
const now = new Date( '2026-12-22T10:00:00Z' )
const pages: Record<string, string> = {
    'Marvel Cinematic Universe timeline': fs.readFileSync( 'test/fixtures/wikipedia-disney-order.html', 'utf8' ),
    'Outline of the Marvel Cinematic Universe': fs.readFileSync( 'test/fixtures/wikipedia-mcu-outline.html', 'utf8' ),
}

const answerWikipedia: FetchLike = async ( url ) => {
    const { hostname, searchParams } = new URL( url )
    const page = searchParams.get( 'page' ) || ''

    return hostname === 'en.wikipedia.org' && pages[ page ]
        ? new Response( JSON.stringify( { parse: { text: pages[ page ] } } ) )
        : new Response( '{}', { status: 404 } )
}

// Not the real README. Its lists grow past the saved pages, and this test has to keep passing.
const emptyReadme = [ 'in-universe-list', 'upcoming-list', 'viewing-order-list' ]
    .map( marker => `## ${ marker }\n<!-- start-${ marker } -->\n\n\n\n<!-- end-${ marker } -->\n` )
    .join( '\n' )

const answerNothing: FetchLike = async () => new Response( 'Execution failed', { status: 404 } )

let directory = ''

async function readAll () {
    const names = [ 'README.md', ...( await fs.readdir( 'src/json' ) ).map( name => `src/json/${ name }` ) ]

    return Object.fromEntries( await Promise.all( names.map( async name => [ name, await fs.readFile( name, 'utf8' ) ] ) ) )
}

beforeAll( async () => {
    directory = await mkdtemp( join( tmpdir(), 'updater-run-' ) )
    await fs.copy( join( repoRoot, 'src/pages/en' ), join( directory, 'src/pages/en' ) )
    process.chdir( directory )
} )

beforeEach( async () => {
    await fs.writeFile( 'README.md', emptyReadme )
    await fs.emptyDir( 'src/json' )

    for ( const name of [ 'listings', 'mcu-timeline-sheet', 'tmdb-regression-report' ] ) {
        await fs.copy( join( repoRoot, `src/json/${ name }.json` ), `src/json/${ name }.json` )
    }
} )

afterAll( async () => {
    process.chdir( repoRoot )
    await rm( directory, { recursive: true } )
} )

test( 'Updates all three lists without a key, and a second run changes nothing', async () => {
    const report = await runUpdate( { now, fetcher: answerWikipedia } )

    expect( report.sources.map( source => source.status ) ).toEqual( [ 'unused', 'updated', 'updated', 'skipped' ] )
    expect( report.lists.map( list => list.keptBecause ) ).toEqual( [ undefined, undefined, undefined ] )
    expect( report.lists.every( list => list.titles > 0 ) ).toBe( true )

    const files = await readAll()

    expect( ( await runUpdate( { now, fetcher: answerWikipedia } ) ).changedFiles ).toEqual( [] )
    expect( await readAll() ).toEqual( files )
} )

test( 'Keeps every list and data file when the sources are down, and says so', async () => {
    await runUpdate( { now, fetcher: answerWikipedia } )

    const { 'src/json/update-state.json': _state, ...before } = await readAll()
    const report = await runUpdate( { now, fetcher: answerNothing } )
    const { 'src/json/update-state.json': state, ...after } = await readAll()

    expect( after ).toEqual( before )
    expect( report.sources.map( source => source.status ) ).toEqual( [ 'unused', 'refused', 'refused', 'skipped' ] )
    expect( JSON.parse( state ).failingSince ).toEqual( {
        'disney-order': '2026-12-22',
        'mcu-releases': '2026-12-22',
        'release-feed': '2026-12-22',
    } )
    expect( report.releaseData ).toEqual( { from: 'this repository', checkedAt: '2026-12-22' } )

    const recovered = await runUpdate( { now, fetcher: answerWikipedia } )

    expect( recovered.changedFiles ).toEqual( [ './src/json/update-state.json' ] )
} )

test( 'One broken source does not stop the other', async () => {
    const report = await runUpdate( {
        now,
        fetcher: async url => url.includes( 'Outline' ) ? answerWikipedia( url ) : new Response( '<html>', { status: 200 } ),
    } )

    expect( report.sources.map( source => source.status ) ).toEqual( [ 'unused', 'refused', 'updated', 'skipped' ] )
    expect( report.lists.map( list => list.name ) ).toEqual( [ 'Upcoming', 'Viewing order' ] )
} )

// TMDB answers with the titles we already have
function answerTmdb ( stored: any[], change = ( listing: any ) => listing ): FetchLike {
    const isMovie = ( listing: any ) => listing.tags.includes( 'movie' ) || listing.media_type === 'movie'

    return async ( url ) => {
        const { hostname, pathname, searchParams } = new URL( url )

        if ( hostname !== 'api.themoviedb.org' ) {
            return answerWikipedia( url )
        }

        const tag = searchParams.has( 'with_companies' ) ? `company-${ searchParams.get( 'with_companies' ) }` : `list-${ pathname.split( '/' ).pop() }`
        const matching = stored
            .filter( ( listing: any ) => listing.tags.includes( tag ) )
            .filter( ( listing: any ) => !pathname.includes( 'discover' ) || isMovie( listing ) === pathname.endsWith( 'movie' ) )
            .map( ( { slug: _slug, tags: _tags, ...listing }: any ) => change( listing ) )

        return new Response( JSON.stringify( { results: matching, items: matching } ) )
    }
}

test( 'Takes TMDB data back out when the site check fails, and still updates the lists', async () => {
    const listingsBefore = await fs.readFile( 'src/json/listings.json', 'utf8' )
    const fetcher = answerTmdb( JSON.parse( listingsBefore ), listing => listing.id === 1726 ? { ...listing, overview: 'A better overview.' } : listing )

    const failed = await runUpdate( { now, fetcher, tmdbApiKey: 'key', tmdbMinIntervalMs: 0, checkSite: () => false } )

    expect( failed.sources[ 3 ].status ).toBe( 'refused' )
    expect( failed.lists[ 0 ].titles ).toBeGreaterThan( 0 )
    expect( await fs.readFile( 'src/json/listings.json', 'utf8' ) ).toBe( listingsBefore )

    const passed = await runUpdate( { now, fetcher, tmdbApiKey: 'key', tmdbMinIntervalMs: 0, checkSite: () => true } )

    expect( passed.sources[ 3 ].status ).toBe( 'updated' )
    expect( passed.changedFiles ).toContain( './src/pages/en/iron-man-1726.md' )
    expect( await fs.readFile( 'src/pages/en/iron-man-1726.md', 'utf8' ) ).toContain( 'A better overview.' )
} )

test( 'Keeps a title on the homepage when TMDB leaves it out', async () => {
    const stored = await fs.readJson( 'src/json/listings.json' )
    // Shown only because listings.json backs its name
    const leftOut = stored.find( ( listing: any ) => listing.id === 1293690 )

    const getCards = async () => {
        const snapshotTitleById = new Map<number, string>( ( await fs.readJson( 'src/json/listings.json' ) )
            .map( ( listing: any ) => [ listing.id, normalizeTitleForTimelineMatch( listing.title ) ] ) )

        return resolveHomepageListings( await getAllListings(), { now, snapshotTitleById } ).map( listing => listing.title ).sort()
    }

    const cards = await getCards()

    expect( cards ).toContain( leftOut.title )

    const report = await runUpdate( {
        now,
        fetcher: answerTmdb( stored.filter( ( listing: any ) => listing.id !== leftOut.id ) ),
        tmdbApiKey: 'key',
        tmdbMinIntervalMs: 0,
    } )

    expect( report.sources[ 3 ].notes.join( ' ' ) ).toContain( leftOut.title )
    expect( await fs.readJson( 'src/json/listings.json' ) ).toContainEqual( leftOut )
    expect( await getCards() ).toEqual( cards )
} )

// The website publishes its data. It and Wikipedia can each be fine, wrong or gone.
describe( 'With the data the website publishes', () => {
    const rows = fs.readJsonSync( join( repoRoot, 'test/fixtures/timeline-catalog.json' ) )
    const published: ReleaseFeed = makePublicFeed( fs.readJsonSync( join( repoRoot, 'test/fixtures/release-record.json' ) ) )
    const firstDay = Date.parse( published.checkedAt )

    // An invented show, because our pages and corrections for real titles change over time
    const show = 'Marvel Test Pattern'
    const [ firstDate, nextDate ] = [ '2027-12-17', '2028-02-18' ]

    function makeOutline ( date: string ) {
        const outline = pages[ 'Outline of the Marvel Cinematic Universe' ]
        const start = outline.lastIndexOf( '<tr', outline.indexOf( 'Zodiac' ) )

        return `${ outline.slice( 0, start ) }<tr><th scope="row">${ show }</th><td>1</td><td><span class="dtstart">${ date }</span></td></tr>${ outline.slice( start ) }`
    }

    // What the Worker would publish on that day
    async function makeFeed ( day: number, { date = firstDate, acceptedAt = '2026-12-22', change }: {
        date?: string
        acceptedAt?: string
        change?: ( feed: ReleaseFeed ) => void
    } = {} ) {
        const feed: ReleaseFeed = structuredClone( published )
        const checkedAt = new Date( firstDay + day * 24 * 60 * 60 * 1000 ).toISOString()

        feed.checkedAt = checkedAt
        feed.sources = feed.sources.map( source => ( { ...source, checkedAt } ) )
        feed.accepted.mcuReleases = { ...feed.accepted.mcuReleases, acceptedAt, releases: parseMcuReleases( makeOutline( date ) ) }
        feed.releases = resolveReleases( {
            accepted: feed.accepted.mcuReleases,
            listings: await getAllListings(),
            listingsDate: snapshot.date,
            today: checkedAt.slice( 0, 10 ),
        } ).releases
        change?.( feed )

        return feed
    }

    async function run ( day: number, feed?: unknown, date = firstDate ) {
        const requests: string[] = []
        const report = await runUpdate( {
            // The daily run comes a few hours after one of the Worker's
            now: new Date( firstDay + day * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000 ),
            fetcher: async ( url ) => {
                requests.push( new URL( url ).hostname )

                if ( url === releaseFeedUrl ) {
                    return feed ? Response.json( feed ) : new Response( '', { status: 404 } )
                }

                return url.includes( 'Outline' ) ? Response.json( { parse: { text: makeOutline( date ) } } ) : answerWikipedia( url )
            },
        } )
        const { releases } = await fs.readJson( 'src/json/releases.json' )

        return {
            report,
            requests,
            date: releases.find( ( release: any ) => release.title === show ).date,
            // Netlify does not build for the memory between runs
            changed: report.changedFiles.filter( path => !path.includes( 'update-state' ) ),
        }
    }

    const compareWithWebsite = async ( { releases, checkedAt }: ReleaseFeed ) => compareUpcoming(
        readUpcomingList( await fs.readFile( 'README.md', 'utf8' ) ),
        readCatalog( applyReleases( rows, releases, '2026-12-12' ), checkedAt.slice( 0, 10 ) ),
    )

    test( 'the README lists exactly what the website lists, and Wikipedia is left alone', async () => {
        const feed = await makeFeed( 0 )
        const { report, requests } = await run( 0, feed )

        expect( requests ).toEqual( [ 'marvelorder.com' ] )
        expect( report.releaseData ).toEqual( { from: 'marvelorder.com', checkedAt: feed.checkedAt } )
        expect( makeUpdateSummary( report ) ).toContain( 'Release data: from marvelorder.com, last checked 3 hours ago (2026-12-23 01:41 UTC).' )
        expect( makeWarnings( report ) ).toEqual( [] )
        expect( await compareWithWebsite( feed ) ).toEqual( [] )
        expect( ( await run( 1, await makeFeed( 1 ) ) ).report.changedFiles ).toEqual( [] )
    } )

    test( 'a new date on the website reaches the README', async () => {
        await run( 0, await makeFeed( 0 ) )

        const feed = await makeFeed( 1, { date: nextDate, acceptedAt: '2026-12-24' } )

        expect( await compareWithWebsite( feed ) ).toEqual( [ `${ show } is "December 17, 2027" in the README and "February 18, 2028" on the website` ] )

        const { report, changed } = await run( 1, feed )

        expect( report.sources[ 0 ] ).toMatchObject( { status: 'updated', notes: [ `${ show }: Season 1: 2027-12-17 to 2028-02-18.` ] } )
        expect( changed ).toEqual( [ './README.md', './src/json/mcu-releases.json', './src/json/releases.json' ] )
        expect( await compareWithWebsite( feed ) ).toEqual( [] )
    } )

    test( 'reads Wikipedia when the data is missing, broken, old or doubtful, and changes nothing by that', async () => {
        await run( 0, await makeFeed( 0 ) )

        const useless: Array<[ string, unknown ]> = [
            [ 'HTTP 404', undefined ],
            [ 'version', { ...await makeFeed( 1 ), version: 2 } ],
            [ 'its last check was on 2026-12-21', await makeFeed( -2 ) ],
            [ 'could not read "MCU release dates (Wikipedia)" since 2026-12-20', await makeFeed( 1, { change: ( feed ) => {
                Object.assign( feed.sources[ 0 ], { checkedAt: '2026-12-20T01:41:00.000Z', failingSince: '2026-12-20', problem: 'HTTP 403' } )
            } } ) ],
            [ 'it lost 20 of', await makeFeed( 1, { change: ( feed ) => {
                feed.accepted.mcuReleases.releases.splice( 0, 20 )
            } } ) ],
            [ 'came out long ago', await makeFeed( 1, { change: ( feed ) => {
                feed.accepted.mcuReleases.releases.slice( 0, 4 ).forEach( release => release.date = '2030-01-01' )
            } } ) ],
            [ 'it lost', await makeFeed( 1, { change: ( feed ) => {
                feed.releases = feed.releases.filter( release => release.state !== 'upcoming' )
            } } ) ],
            // The data under it still looks fine
            [ 'upcoming titles at once', await makeFeed( 1, { change: ( feed ) => {
                feed.releases.filter( release => release.state === 'upcoming' ).forEach( release => release.date = '2035' )
            } } ) ],
        ]

        for ( const [ reason, feed ] of useless ) {
            const { report, requests, changed } = await run( 1, feed )

            expect( report.sources[ 0 ].status ).toBe( 'unused' )
            expect( report.sources[ 0 ].notes.join() ).toContain( reason )
            expect( report.releaseData.from ).toBe( 'Wikipedia' )
            expect( requests ).toEqual( [ 'marvelorder.com', 'en.wikipedia.org', 'en.wikipedia.org' ] )
            expect( changed ).toEqual( [] )
            expect( makeWarnings( report )[ 0 ] ).toContain( 'Release data (marvelorder.com) cannot be used since 2026-12-24.' )
        }

        // Back to normal, with nothing left in the memory
        await run( 2, await makeFeed( 2 ) )

        expect( await fs.readJson( 'src/json/update-state.json' ) ).toMatchObject( { failingSince: {}, candidates: {} } )
    } )

    test( 'never goes back to an older date when the website returns from an outage', async () => {
        const dates: string[] = []
        const visit = async ( day: number, feed?: unknown ) => {
            const result = await run( day, feed, day === 0 ? firstDate : nextDate )

            dates.push( result.date )

            return result
        }

        await visit( 0, await makeFeed( 0 ) )
        // The website is gone. Wikipedia has a new date, which needs two looks as always.
        await visit( 1 )
        await visit( 2 )

        // The website is back with what it had, and needs its own two looks
        const { report } = await visit( 3, await makeFeed( 3 ) )

        expect( report.sources[ 0 ].status ).toBe( 'unused' )
        expect( report.sources[ 0 ].notes.join() ).toContain( 'the website still has data from 2026-12-22, and ours is from 2026-12-25' )
        expect( makeWarnings( report ) ).toEqual( [] )

        const caughtUp = await visit( 4, await makeFeed( 4, { date: nextDate, acceptedAt: '2026-12-27' } ) )

        expect( caughtUp.report.releaseData.from ).toBe( 'marvelorder.com' )
        expect( caughtUp.changed ).toEqual( [] )
        expect( dates ).toEqual( [ firstDate, firstDate, nextDate, nextDate, nextDate ] )
    } )

    test( 'follows the website in the end when the two stay apart', async () => {
        const dates: string[] = []

        for ( let day = 0; day <= 11; day++ ) {
            const feed = day === 1 || day === 2 ? undefined : await makeFeed( day )

            dates.push( ( await run( day, feed, day === 0 ? firstDate : nextDate ) ).date )
        }

        // Ours from day 2 to 10, the website's from day 11 on
        expect( dates ).toEqual( [ ...new Array( 2 ).fill( firstDate ), ...new Array( 9 ).fill( nextDate ), firstDate ] )
    } )
} )
