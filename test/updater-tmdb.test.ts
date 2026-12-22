import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import fs from 'fs-extra'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'

import { fetchJson } from '~/src/helpers/node/updater/fetch-source.ts'
import { UpdateState } from '~/src/helpers/node/updater/state.ts'
import {
    applyFiles,
    decideTmdbListings,
    fetchTmdbListings,
    type TmdbListing,
} from '~/src/helpers/node/updater/tmdb.ts'

const now = new Date( '2026-12-21T10:00:00Z' )
const apiKey = 'not-a-real-key'

function makeResponse ( data: unknown, status = 200 ) {
    return new Response( JSON.stringify( data ), { status } )
}

function makeListing ( id: number, title: string, extra: Partial<TmdbListing> = {} ): TmdbListing {
    return {
        id,
        title,
        slug: title.toLowerCase().replaceAll( ' ', '-' ),
        tags: [ 'movie', 'company-420' ],
        release_date: '2020-01-01',
        overview: 'Overview',
        ...extra,
    }
}

const catalog = Array.from( { length: 60 }, ( _, index ) => makeListing( index + 1, `Movie Number ${ index + 1 }` ) )

function decide ( fetched: TmdbListing[], options: Partial<Parameters<typeof decideTmdbListings>[ 0 ]> = {} ) {
    return decideTmdbListings( {
        previous: catalog,
        fetched,
        lastPullAt: '2026-12-20T10:00:00Z',
        state: new UpdateState( {}, now ),
        ...options,
    } )
}

const replaceFirst = ( change: Partial<TmdbListing> ) => [ { ...catalog[ 0 ], ...change }, ...catalog.slice( 1 ) ]

describe( 'TMDB requests', () => {
    test( 'read every page, merge tags and keep movies apart from shows with the same id', async () => {
        const listings = await fetchTmdbListings( {
            apiKey,
            minIntervalMs: 0,
            fetcher: async ( url ) => {
                const { pathname, searchParams } = new URL( url )
                const page = Number( searchParams.get( 'page' ) )

                expect( searchParams.get( 'api_key' ) ).toBe( apiKey )

                if ( pathname === '/3/discover/movie' ) {
                    return makeResponse( {
                        total_pages: 2,
                        results: [ { id: page, title: `Film ${ page }`, release_date: '2020-01-01', popularity: 9, unknown_field: true } ],
                    } )
                }

                if ( pathname === '/3/discover/tv' ) {
                    return makeResponse( { total_pages: 1, results: [ { id: 1, name: 'Show 1', first_air_date: '2021-01-01' } ] } )
                }

                return makeResponse( { items: [ { id: 2, title: 'Film 2', media_type: 'movie', release_date: '2020-01-01' } ] } )
            },
        } )

        expect( listings.map( listing => [ listing.id, listing.title, listing.slug ] ) ).toEqual( [
            [ 1, 'Show 1', 'show-1' ],
            [ 1, 'Film 1', 'film-1' ],
            [ 2, 'Film 2', 'film-2' ],
        ] )
        expect( listings[ 2 ].tags ).toEqual( expect.arrayContaining( [ 'movie', 'company-420', 'list-8204859' ] ) )
        expect( listings[ 1 ] ).not.toHaveProperty( 'popularity' )
        expect( listings[ 1 ] ).not.toHaveProperty( 'unknown_field' )
    } )

    test( 'never put the key in an error', async () => {
        const failures = [
            async () => makeResponse( {}, 401 ),
            async () => {
                throw new Error( `connect failed for https://api.themoviedb.org/3?api_key=${ apiKey }` )
            },
        ]

        for ( const fetcher of failures ) {
            const error = await fetchTmdbListings( { apiKey, fetcher, minIntervalMs: 0, backoffMs: 0 } ).catch( reason => reason )

            expect( error ).toBeInstanceOf( Error )
            expect( `${ error.message } ${ error.stack }` ).not.toContain( apiKey )
        }
    } )

    test( 'retry passing errors and give up at once on refusals', async () => {
        const answers = [ 503, 429, 200 ]
        let calls = 0

        const fetcher = async () => makeResponse( { ok: true }, answers[ calls++ ] )

        expect( await fetchJson( 'https://example.com', { label: 'Example', fetcher, backoffMs: 0 } ) ).toEqual( { ok: true } )
        expect( calls ).toBe( 3 )

        calls = 0

        await expect( fetchJson( 'https://example.com', {
            label: 'Example',
            backoffMs: 0,
            fetcher: async () => {
                calls++

                return makeResponse( {}, 403 )
            },
        } ) ).rejects.toThrowError( 'Example answered HTTP 403' )
        expect( calls ).toBe( 1 )
    } )
} )

describe( 'TMDB changes', () => {
    test( 'publish normal edits', () => {
        const { listings, refusal } = decide( replaceFirst( { overview: 'Better overview' } ) )

        expect( refusal ).toBe( '' )
        expect( listings.find( listing => listing.id === 1 )?.overview ).toBe( 'Better overview' )
    } )

    test( 'never erase a value with an empty one', () => {
        const first = decide( replaceFirst( { release_date: '', overview: '' } ) ).listings.find( listing => listing.id === 1 )

        expect( first ).toMatchObject( { release_date: '2020-01-01', overview: 'Overview' } )
    } )

    test( 'hold an odd rename for a week, unless another source uses the name', () => {
        const fetched = replaceFirst( { title: 'Totally Different', slug: 'totally-different' } )
        const getTitle = ( options = {} ) => decide( fetched, options ).listings.find( listing => listing.id === 1 )?.title

        expect( getTitle() ).toBe( 'Movie Number 1' )
        expect( getTitle( { corroboratedTitles: [ 'Totally Different' ] } ) ).toBe( 'Totally Different' )

        const state = new UpdateState( { candidates: { 'tmdb:title:movie:1': { value: 'Totally Different', firstSeen: '2026-12-13T10:00:00Z' } } }, now )

        expect( getTitle( { state } ) ).toBe( 'Totally Different' )
    } )

    test( 'add a new title on the second day', () => {
        const fetched = [ ...catalog, makeListing( 500, 'Brand New Film' ) ]
        const state = new UpdateState( {}, now )

        expect( decide( fetched, { state } ).listings ).toHaveLength( 60 )

        const nextDay = new UpdateState( JSON.parse( JSON.stringify( state ) ), new Date( Number( now ) + 24 * 60 * 60 * 1000 ) )

        expect( decide( fetched, { state: nextDay } ).listings ).toHaveLength( 61 )
        expect( nextDay.toJSON().candidates ).toEqual( {} )
    } )

    test( 'refuse a pull that loses or renames too much', () => {
        expect( decide( catalog.slice( 10 ) ).refusal ).toContain( '10 titles disappeared' )
        expect( decide( catalog.map( listing => ( { ...listing, title: `${ listing.title } Again` } ) ) ).refusal ).toContain( 'renamed' )
    } )
} )

describe( 'Files', () => {
    let directory = ''

    beforeEach( async () => {
        directory = await mkdtemp( join( tmpdir(), 'updater-' ) )
        await fs.writeFile( join( directory, 'old.md' ), 'before' )
    } )

    afterEach( () => rm( directory, { recursive: true } ) )

    test( 'the key reader masks every stored value and passes on only the TMDB key', async () => {
        const outputPath = join( directory, 'output' )
        const stored = [ '# comment', 'OTHER_KEY=other secret', 'TMDB_API_KEY="tmdb secret"', 'LONG=first', 'second' ].join( '\n' )

        const log = execFileSync( 'bash', [ 'scripts/read-tmdb-key.sh' ], {
            encoding: 'utf8',
            env: {
                PATH: process.env.PATH,
                GITHUB_OUTPUT: outputPath,
                ACTIONS_ENV: Buffer.from( stored ).toString( 'base64' ),
            },
        } )
        const [ masks, rest ] = [ true, false ].map( isMask => log.split( '\n' ).filter( line => line.startsWith( '::add-mask::' ) === isMask ) )

        expect( masks ).toEqual( [ 'other secret', '"tmdb secret"', 'tmdb secret', 'first', 'second' ].map( value => `::add-mask::${ value }` ) )
        expect( rest.join( ' ' ).trim() ).toBe( 'Found a TMDB key.' )
        expect( await fs.readFile( outputPath, 'utf8' ) ).toBe( 'key=tmdb secret\n' )
    } )

    test( 'go back to what they were when the site check fails', async () => {
        const changes = new Map( [
            [ join( directory, 'old.md' ), 'after' ],
            [ join( directory, 'new.md' ), 'new' ],
        ] )

        expect( await applyFiles( changes, () => false ) ).toBe( false )
        expect( await fs.readFile( join( directory, 'old.md' ), 'utf8' ) ).toBe( 'before' )
        expect( await fs.pathExists( join( directory, 'new.md' ) ) ).toBe( false )

        expect( await applyFiles( changes, () => true ) ).toBe( true )
        expect( await fs.readFile( join( directory, 'old.md' ), 'utf8' ) ).toBe( 'after' )
    } )
} )
