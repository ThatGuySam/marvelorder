// What the updater Worker (preview/updater) keeps in KV, and what everyone else reads from it.
//
// It is one record under one key, so a reader never sees half of a change. The timeline Worker
// serves the public part at https://marvelorder.com/timeline/releases.json.
//
// Whoever reads a record checks it here first. A bad one must never reach a page.
//
// Uses relative imports only, like timeline-catalog.ts, so Node and both Workers can load it.

import {
    isExactDate,
    isReleaseDate,
} from './release-date.ts'
import type { ReleaseCorrection } from './corrections.ts'
import type { DisneyOrder } from './disney-order.ts'
import type { McuReleases } from './mcu-releases.ts'
import type { ResolvedRelease } from './resolve-releases.ts'
import type { UpdateState } from './state.ts'

// Goes up when an older reader could misread the record. A reader refuses versions it does not know.
export const recordVersion = 1

export const recordKey = `releases:v${ recordVersion }`

export interface RecordSource {
    // mcu-releases, disney-order or corrections
    id: string
    name: string
    url: string
    // The day the data now in use was accepted
    acceptedAt?: string
    // The last time the source could be read
    checkedAt: string
    // Only while it is failing: since which day, and what went wrong
    failingSince?: string
    problem?: string
}

export interface ReleaseFeed {
    version: number
    // The last recorded run. A healthy updater moves this at least twice a day.
    checkedAt: string
    // The last time a title, season, date or anything else in the releases changed
    changedAt: string
    sources: RecordSource[]
    // Everything from resolveReleases(), not only what is upcoming
    releases: ResolvedRelease[]
    // The same shape as src/json/mcu-releases.json and src/json/disney-plus-order.json
    accepted: {
        mcuReleases: McuReleases
        disneyOrder: DisneyOrder
    }
    notes: string[]
}

export type CollectorMemory = ReturnType<UpdateState[ 'toJSON' ]>

export interface ReleaseRecord extends ReleaseFeed {
    // The last good copy of the corrections file
    corrections: ReleaseCorrection[]
    memory: CollectorMemory
}

type Check = ( value: any ) => boolean

const matches = ( pattern: RegExp ): Check => value => typeof value === 'string' && pattern.test( value )

const isLine = matches( /^[^<>\p{Cc}]{1,200}$/u )

const isMoment: Check = value => matches( /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/ )( value ) && Number.isFinite( Date.parse( value ) )

const isDay: Check = value => typeof value === 'string' && isExactDate( value )

const isDate: Check = value => value === '' || ( typeof value === 'string' && isReleaseDate( value ) )

const isNames: Check = value => Array.isArray( value ) && value.length <= 20 && value.every( isLine )

// Links end up in pages, so nothing but plain https addresses
const isLink: Check = value => matches( /^https:\/\/[^\s<>"]{1,400}$/ )( value ) && URL.canParse( value )

const isText: Check = value => typeof value === 'string' && value.length <= 4000

const oneOf = ( ...values: unknown[] ): Check => value => values.includes( value )

const optional = ( check: Check ): Check => value => value === undefined || check( value )

const releaseChecks: Record<keyof ResolvedRelease, Check> = {
    id: matches( /^(?:(?:movie|tv)\/\d+|title\/[a-z0-9-]+)(?:\/[a-z0-9-]+)?$/ ),
    title: isLine,
    season: optional( isLine ),
    type: oneOf( 'movie', 'tv' ),
    date: isDate,
    state: oneOf( 'upcoming', 'undated', 'shelved', 'released', 'lapsed' ),
    mcu: oneOf( true, false ),
    url: optional( value => isLink( value ) && value.startsWith( 'https://marvelorder.com/' ) ),
    editUrl: optional( value => isLink( value ) && value.startsWith( 'https://github.com/ThatGuySam/marvelorder/' ) ),
    slug: optional( matches( /^[a-z0-9-]+$/ ) ),
    status: optional( isLine ),
    description: optional( isText ),
    source: isLink,
    checked: optional( isDay ),
}

const sourceChecks: Record<keyof RecordSource, Check> = {
    id: matches( /^[a-z-]+$/ ),
    name: isLine,
    url: isLink,
    acceptedAt: optional( isDay ),
    checkedAt: isMoment,
    failingSince: optional( isDay ),
    problem: optional( isText ),
}

const mcuReleaseChecks: Record<keyof McuReleases[ 'releases' ][ number ], Check> = {
    title: isLine,
    season: optional( isLine ),
    type: oneOf( 'film', 'series', 'special' ),
    date: isDate,
    formerly: optional( isNames ),
    listedSince: optional( isDay ),
    datedSince: optional( isDay ),
    unconfirmedSince: optional( isDay ),
    vagueDate: optional( isDate ),
    missingSince: optional( isDay ),
}

const orderEntryChecks: Record<keyof DisneyOrder[ 'entries' ][ number ], Check> = {
    title: isLine,
    season: optional( value => Number.isInteger( value ) && value > 0 ),
}

const acceptedChecks: Record<'source' | 'license' | 'acceptedAt', Check> = {
    source: isLink,
    license: isLine,
    acceptedAt: isDay,
}

// Fields it does not know are fine. A newer updater may add some.
function checkFields ( name: string, value: any, checks: Record<string, Check> ) {
    if ( typeof value !== 'object' || value === null ) {
        throw new Error( `${ name } is missing` )
    }

    for ( const [ field, check ] of Object.entries( checks ) ) {
        if ( !check( value[ field ] ) ) {
            throw new Error( `${ name } has a ${ field } that cannot be used` )
        }
    }
}

function checkList ( name: string, list: any, minimum: number, checks: Record<string, Check> ) {
    if ( !Array.isArray( list ) || list.length < minimum || list.length > 1000 ) {
        throw new Error( `${ name } is not a list of ${ minimum } to 1000` )
    }

    for ( const [ index, value ] of list.entries() ) {
        checkFields( `${ name } ${ index + 1 }`, value, checks )
    }
}

export function parseReleases ( value: unknown ) {
    const releases = value as ResolvedRelease[]

    checkList( 'releases', releases, 1, releaseChecks )

    if ( new Set( releases.map( release => release.id ) ).size !== releases.length ) {
        throw new Error( 'a release is there twice' )
    }

    return releases
}

export function parseAcceptedReleases ( value: unknown ) {
    const data = value as McuReleases

    checkFields( 'mcuReleases', data, acceptedChecks )
    checkList( 'mcuReleases', data.releases, 80, mcuReleaseChecks )

    return data
}

export function parseAcceptedOrder ( value: unknown ) {
    const data = value as DisneyOrder

    checkFields( 'disneyOrder', data, acceptedChecks )
    checkList( 'disneyOrder', data.entries, 60, orderEntryChecks )

    return data
}

// Takes the public JSON or a whole record. Throws when anything in it cannot be trusted.
export function parseFeed<Feed extends ReleaseFeed = ReleaseFeed> ( value: unknown ) {
    const feed = value as Feed

    checkFields( 'the record', feed, {
        version: oneOf( recordVersion ),
        checkedAt: isMoment,
        changedAt: isMoment,
        accepted: accepted => typeof accepted === 'object' && accepted !== null,
        notes: notes => Array.isArray( notes ) && notes.every( isText ),
    } )
    checkList( 'sources', feed.sources, 1, sourceChecks )
    parseReleases( feed.releases )
    parseAcceptedReleases( feed.accepted.mcuReleases )
    parseAcceptedOrder( feed.accepted.disneyOrder )

    return feed
}

// The part anyone may see
export function makePublicFeed ( { version, checkedAt, changedAt, sources, releases, accepted, notes }: ReleaseFeed ): ReleaseFeed {
    return { version, checkedAt, changedAt, sources, releases, accepted, notes }
}
