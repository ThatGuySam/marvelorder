import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { parseCorrections } from '~/src/helpers/node/updater/corrections.ts'
import {
    decideMcuReleases,
    parseMcuReleases,
    type McuRelease,
    type McuReleases,
} from '~/src/helpers/node/updater/mcu-releases.ts'
import { isFutureDate } from '~/src/helpers/node/updater/release-date.ts'
import {
    parseAcceptedReleases,
    parseReleases,
} from '~/src/helpers/node/updater/release-record.ts'
import {
    getUpcoming,
    resolveReleases,
} from '~/src/helpers/node/updater/resolve-releases.ts'
import { UpdateState } from '~/src/helpers/node/updater/state.ts'
import {
    applyReleases,
    catalogToListings,
    getCatalogUpcoming,
    type CatalogRow,
} from '~/src/helpers/node/updater/timeline-catalog.ts'
import { getTitleKey } from '~/src/helpers/node/updater/title-key.ts'

// Pages anyone can edit are wrong for a day, or for weeks, and plans really change. Whatever
// happens on them, a page that is right again for six weeks has to give a list that is right,
// without anyone doing anything. Every run makes the same edits, because the dice are loaded.

const read = ( name: string ) => readFileSync( `test/fixtures/${ name }`, 'utf8' )
const rows: CatalogRow[] = JSON.parse( read( 'timeline-catalog.json' ) )
const corrections = parseCorrections( JSON.parse( read( 'release-corrections.json' ) ) )
const observed = parseMcuReleases( read( 'wikipedia-mcu-outline.html' ) )
const listings = catalogToListings( rows )
const snapshotDate = '2026-12-12'
const start = Date.parse( '2026-12-23T01:41:00Z' )
const [ wildDays, calmDays ] = [ 90, 42 ]

const getDay = ( day: number ) => new Date( start + day * 24 * 60 * 60 * 1000 )
const getDate = ( day: number ) => getDay( day ).toISOString().slice( 0, 10 )

function makeDice ( seed: number ) {
    return ( sides: number ) => {
        seed = ( seed * 1103515245 + 12345 ) % 2147483648

        return Math.floor( seed / 2147483648 * sides )
    }
}

type Slip = { until: number, change: ( release: McuRelease ) => McuRelease | null }

// Three months of slips and real news, then six weeks of a page that is right
function live ( seed: number ) {
    const roll = makeDice( seed )
    const log: string[] = []
    const truth = observed.map( release => ( { ...release } ) )
    const slips = new Map<McuRelease, Slip>()
    const isAhead = ( release: McuRelease, day: number ) => isFutureDate( release.date, getDate( day ) )
    const makeDay = ( day: number ) => getDate( day + 30 + roll( 1200 ) )

    let data: McuReleases = { source: 'https://en.wikipedia.org/wiki/X', license: 'CC BY-SA 4.0', acceptedAt: '2026-12-22', releases: observed }
    let saved = {}

    const resolve = ( day: number ) => {
        const today = getDate( day )
        const { releases } = resolveReleases( { accepted: data, listings, listingsDate: snapshotDate, today, corrections } )
        const catalog = applyReleases( rows, releases, snapshotDate )
        const label = ( { title, season = '', date }: { title: string, season?: string, date: string } ) => [ title, season, date ].join( ' | ' )

        parseReleases( releases )
        // The website shows what the list says, on every single day
        expect( getCatalogUpcoming( catalog, today ).map( label ).sort(), log.join( '\n' ) ).toEqual( getUpcoming( releases, today ).map( label ).sort() )
        expect( new Set( catalog.map( row => row.slug ) ).size ).toBe( catalog.length )

        return getUpcoming( releases, today )
    }

    for ( let day = 0; day < wildDays + calmDays; day++ ) {
        for ( const release of truth ) {
            if ( day >= wildDays || !isAhead( release, day ) || slips.has( release ) || roll( 40 ) > 0 ) {
                continue
            }

            const { title, season, date } = release
            const slip = ( name: string, change: Slip[ 'change' ] ) => {
                const until = day + 1 + roll( 25 )

                slips.set( release, { until, change } )
                log.push( `${ getDate( day ) } to ${ getDate( until ) }: ${ title } ${ season || '' } ${ date } ${ name }` )
            }
            const plan = ( fields: Partial<McuRelease> ) => {
                Object.assign( release, fields )
                log.push( `${ getDate( day ) }: ${ title } ${ season || '' } ${ date } is now ${ release.title } ${ release.date }` )
            }

            const events = [
                () => slip( 'with a wrong year', row => ( { ...row, date: `20${ 10 + day % 9 }${ row.date.slice( 4 ) }` } ) ),
                () => slip( 'with a wrong date', row => ( { ...row, date: '2031-11-11' } ) ),
                () => slip( 'with only its year', row => ( { ...row, date: row.date.slice( 0, 4 ) } ) ),
                () => slip( 'without a date', row => ( { ...row, date: '' } ) ),
                () => slip( 'gone', () => null ),
                () => plan( { date: makeDay( day ) } ),
                () => plan( { date: makeDay( day ).slice( 0, 7 ) } ),
                () => plan( { date: makeDay( day + 365 ).slice( 0, 4 ) } ),
                () => plan( { title: `${ title.replace( / film$|Untitled /g, '' ) }: Part ${ [ 'One', 'Two', 'Three' ][ roll( 3 ) ] }` } ),
            ]

            events[ roll( events.length ) ]()
        }

        const page = truth.flatMap( ( release ) => {
            const slip = slips.get( release )

            if ( slip && ( slip.until <= day || day >= wildDays ) ) {
                slips.delete( release )
            }

            return slips.get( release )?.change( release ) ?? ( slips.has( release ) ? [] : { ...release } )
        } )
        const state = new UpdateState( saved, getDay( day ) )
        const decision = decideMcuReleases( data, page, state )

        expect( decision.status ).not.toBe( 'refused' )

        // The way it goes to KV and back
        data = parseAcceptedReleases( JSON.parse( JSON.stringify( decision.data ) ) )
        saved = JSON.parse( JSON.stringify( state ) )
        resolve( day )
    }

    const lastDay = wildDays + calmDays - 1
    const describe = ( { title, season = '', date }: { title: string, season?: string, date: string } ) => `${ getTitleKey( title ) } ${ season } ${ date }`
    // Only corrections and our own pages speak for these three. Armor Wars has no date.
    const others = new Set( [ 'movie/911916', 'tv/138502/season-3', 'tv/138502/season-4', 'movie/1030022' ] )

    return {
        log,
        list: resolve( lastDay ).filter( release => !others.has( release.id ) ).map( release => describe( { ...release, season: release.season || truth.find( row => getTitleKey( row.title ) === getTitleKey( release.title ) )?.season } ) ).sort(),
        truth: truth.filter( release => isAhead( release, lastDay ) ).map( describe ).sort(),
    }
}

test( 'The list is right again six weeks after the source is, whatever happened before', () => {
    // 250 passed on December 23, 2026, in five minutes
    const trials = Number( process.env.TRIALS || 6 )

    for ( let seed = 1; seed <= trials; seed++ ) {
        const { log, list, truth } = live( seed )

        expect( log.length ).toBeGreaterThan( 5 )
        expect( list, `Seed ${ seed }:\n${ log.join( '\n' ) }` ).toEqual( truth )
    }
}, 600_000 )
