import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import fs from 'fs-extra'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'

import { resolveHomepageListings } from '~/src/helpers/node/homepage-listings.ts'
import { getAllListings } from '~/src/helpers/node/listing-files.ts'
import { normalizeTitleForTimelineMatch } from '~/src/helpers/node/timeline-matcher.ts'
import type { FetchLike } from '~/src/helpers/node/updater/fetch-source.ts'
import { runUpdate } from '~/src/helpers/node/updater/run-update.ts'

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

    expect( report.sources.map( source => source.status ) ).toEqual( [ 'updated', 'updated', 'skipped' ] )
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
    expect( report.sources.map( source => source.status ) ).toEqual( [ 'refused', 'refused', 'skipped' ] )
    expect( JSON.parse( state ).failingSince ).toEqual( {
        'disney-order': '2026-12-22',
        'mcu-releases': '2026-12-22',
    } )

    const recovered = await runUpdate( { now, fetcher: answerWikipedia } )

    expect( recovered.changedFiles ).toEqual( [ './src/json/update-state.json' ] )
} )

test( 'One broken source does not stop the other', async () => {
    const report = await runUpdate( {
        now,
        fetcher: async url => url.includes( 'Outline' ) ? answerWikipedia( url ) : new Response( '<html>', { status: 200 } ),
    } )

    expect( report.sources.map( source => source.status ) ).toEqual( [ 'refused', 'updated', 'skipped' ] )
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

    expect( failed.sources[ 2 ].status ).toBe( 'refused' )
    expect( failed.lists[ 0 ].titles ).toBeGreaterThan( 0 )
    expect( await fs.readFile( 'src/json/listings.json', 'utf8' ) ).toBe( listingsBefore )

    const passed = await runUpdate( { now, fetcher, tmdbApiKey: 'key', tmdbMinIntervalMs: 0, checkSite: () => true } )

    expect( passed.sources[ 2 ].status ).toBe( 'updated' )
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

    expect( report.sources[ 2 ].notes.join( ' ' ) ).toContain( leftOut.title )
    expect( await fs.readJson( 'src/json/listings.json' ) ).toContainEqual( leftOut )
    expect( await getCards() ).toEqual( cards )
} )
