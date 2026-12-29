import { existsSync } from 'node:fs'

import { describe, expect, test } from 'vitest'

import { getWatchGuides, watchGuides } from '~/src/helpers/node/watch-guides.ts'

const urls = ( pathname: string ) => getWatchGuides( pathname ).map( guide => guide.url )

describe( 'Watch guides on title pages', () => {
    test( 'come from the titles each guide names', () => {
        expect( urls( '/en/x2-36658/' ) ).toContain( '/timeline/guides/x-men-movies-in-order/' )
        expect( urls( '/en/x2-36658' ) ).toEqual( urls( '/en/x2-36658/' ) )
        expect( urls( '/en/iron-man-1726/' ) ).toContain( '/timeline/guides/first-time-mcu/' )
    } )

    test( 'cover a show when a guide names one of its seasons', () => {
        expect( urls( '/en/loki-84958/' ) ).toContain( '/timeline/guides/what-to-watch-before-avengers-secret-wars/' )
    } )

    test( 'stay off pages no guide names', () => {
        expect( urls( '/en/howard-the-duck-10658/' ) ).toEqual( [] )
        expect( urls( '/en/lists/phase-six/' ) ).toEqual( [] )
        expect( urls( '/' ) ).toEqual( [] )
    } )

    test( 'can all be reached from a title page that exists', () => {
        expect( watchGuides.length ).toBeGreaterThan( 0 )

        for ( const { title, pages } of watchGuides ) {
            const linkedFrom = Array.from( pages ).filter( page => existsSync( `src/pages/en/${ page }.md` ) )

            expect( [ title, linkedFrom.length > 0 ] ).toEqual( [ title, true ] )
        }
    } )
} )
