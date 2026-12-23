import { parseHTML } from 'linkedom'

import type { SourceDecision } from '~/src/helpers/node/updater/disney-order.ts'
import {
    getDaysBetween,
    isExactDate,
    isReleaseDate,
} from '~/src/helpers/node/updater/release-date.ts'
import {
    confirmHours,
    slowConfirmHours,
    type UpdateState,
} from '~/src/helpers/node/updater/state.ts'
import {
    getTitleKey,
    isPlainTitle,
} from '~/src/helpers/node/updater/title-key.ts'

// One page that carries every MCU film, series season and special with its date
export const mcuReleasesPage = 'Outline of the Marvel Cinematic Universe'

export const mcuReleasesStateKey = 'mcu-releases'

const minimumReleases = 80
const routineChanges = 8

// Never accept a page that lost, or would change, more than these shares of the rows.
export const maximumMissingShare = 0.1
export const maximumChangedShare = 0.25

// How long the source may disagree with a stored future date before we stop showing it
const unconfirmedGraceDays = 14

const settledAfterDays = 30

export type ReleaseType = 'film' | 'series' | 'special'

export interface McuRelease {
    title: string
    // "2", or a name for seasons that have one: "The Winter Soldier"
    season?: string
    type: ReleaseType
    // Empty until a date is announced
    date: string
    // Set while the source has dropped or blurred a date we had. The date itself is kept.
    unconfirmedSince?: string
}

export interface McuReleases {
    source: string
    license: string
    acceptedAt: string
    releases: McuRelease[]
}

export function getReleaseKey ( { type, title, season }: Pick<McuRelease, 'type' | 'title' | 'season'> ) {
    return [ type, getTitleKey( title ), season || '' ].join( '|' )
}

export function getReleaseLabel ( { title, season }: Pick<McuRelease, 'title' | 'season'> ) {
    if ( !season ) {
        return title
    }

    return /^\d+$/.test( season ) ? `${ title }: Season ${ season }` : `${ title }: ${ season }`
}

export function groupByTitle ( releases: McuRelease[] ) {
    const groups = new Map<string, McuRelease[]>()

    for ( const release of releases ) {
        const key = getTitleKey( release.title )

        groups.set( key, [ ...( groups.get( key ) || [] ), release ] )
    }

    return groups
}

function getText ( element: any ) {
    if ( !element ) {
        return ''
    }

    const copy = element.cloneNode( true )

    for ( const note of copy.querySelectorAll( 'sup, style' ) ) {
        note.remove()
    }

    return copy.textContent.replace( /\s+/g, ' ' ).trim()
}

// Wikipedia marks doubt right behind a claim: "citation needed", "better source needed".
// A date in a cell with such a mark counts as not announced.
function getAnnouncedDate ( row: any ) {
    const date = row.querySelector( '.dtstart' )
    const isDoubted = !!date?.closest( 'td' )?.querySelector( '.Inline-Template' )

    return isDoubted ? '' : getText( date )
}

function getTableType ( table: any ): ReleaseType | null {
    const headings = Array.from( table.querySelectorAll( 'th[scope="col"], th[scope="colgroup"]' ) )
        .map( heading => getText( heading ).toLowerCase() )
    const [ firstHeading = '' ] = headings
    const has = ( pattern: RegExp ) => headings.some( heading => pattern.test( heading ) )

    if ( firstHeading === 'film' && has( /^u\.s\. release date$/ ) && has( /^produced by$/ ) ) {
        return 'film'
    }

    // The tables for web shorts and in-universe news clips credit no showrunner or head writer
    if ( firstHeading === 'series' && has( /^season$/ ) && has( /^originally released$/ ) && has( /^(showrunner|head writer)/ ) ) {
        return 'series'
    }

    if ( firstHeading === 'special' && has( /^release date$/ ) ) {
        return 'special'
    }

    return null
}

function parseReleaseRows ( table: any, type: ReleaseType ) {
    const releases: McuRelease[] = []

    let title = ''
    let titleRowsLeft = 0

    for ( const row of table.querySelectorAll( 'tr' ) ) {
        const heading = row.querySelector( 'th[scope="row"]' )

        if ( heading ) {
            title = getText( heading )
            titleRowsLeft = Number( heading.getAttribute( 'rowspan' ) || 1 )
        }

        // A row without a title of its own belongs to the title that spans it
        if ( titleRowsLeft <= 0 ) {
            continue
        }

        titleRowsLeft -= 1

        const season = type === 'series' ? getText( row.querySelector( 'td' ) ) : ''
        const date = getAnnouncedDate( row )

        if ( !isPlainTitle( title ) ) {
            throw new Error( 'the release tables hold a title that is not a title' )
        }

        if ( type === 'series' && !/^\d+$/.test( season ) && !isPlainTitle( season ) ) {
            throw new Error( `"${ title }" has a season without a name` )
        }

        if ( date.length > 0 && !isReleaseDate( date ) ) {
            throw new Error( `"${ title }" has a date that is not a date` )
        }

        releases.push( {
            title,
            ...( season ? { season } : {} ),
            type,
            date,
        } )
    }

    return releases
}

export function parseMcuReleases ( html: string, minimum = minimumReleases ): McuRelease[] {
    const { document } = parseHTML( `<!DOCTYPE html><html><body>${ html }</body></html>` )
    const releases = new Map<string, McuRelease>()

    for ( const table of document.querySelectorAll( 'table' ) ) {
        const type = getTableType( table )

        if ( !type ) {
            continue
        }

        for ( const release of parseReleaseRows( table, type ) ) {
            const key = getReleaseKey( release )

            if ( releases.has( key ) ) {
                throw new Error( `the release tables list "${ getReleaseLabel( release ) }" twice` )
            }

            releases.set( key, release )
        }
    }

    if ( releases.size < minimum ) {
        throw new Error( `found ${ releases.size } releases, expected at least ${ minimum }` )
    }

    return Array.from( releases.values() )
}

// Released for long enough that a new date would be a mistake, not a late postponement
export function isSettledRelease ( date: string, today: string ) {
    return isExactDate( date ) && date < today && getDaysBetween( date, today ) > settledAfterDays
}

function withoutUnconfirmed ( release: McuRelease ): McuRelease {
    const { unconfirmedSince: _unconfirmedSince, ...confirmed } = release

    return confirmed
}

export function decideMcuReleases ( previous: McuReleases | null, observed: McuRelease[], state: UpdateState ): SourceDecision<McuReleases> {
    const base = {
        source: `https://en.wikipedia.org/wiki/${ mcuReleasesPage.replaceAll( ' ', '_' ) }`,
        license: 'CC BY-SA 4.0',
        acceptedAt: state.today,
    }

    if ( !previous ) {
        return {
            data: { ...base, releases: observed },
            status: 'updated',
            notes: [ `First snapshot with ${ observed.length } releases.` ],
        }
    }

    const observedByKey = new Map( observed.map( release => [ getReleaseKey( release ), release ] ) )
    const previousByKey = new Map( previous.releases.map( release => [ getReleaseKey( release ), release ] ) )
    const missing = previous.releases.filter( release => !observedByKey.has( getReleaseKey( release ) ) )

    if ( missing.length > previous.releases.length * maximumMissingShare ) {
        return {
            data: previous,
            status: 'refused',
            notes: [ `Lost ${ missing.length } of ${ previous.releases.length } releases, which is too many to believe.` ],
        }
    }

    // Collect what is new or different, and how long it has been so
    const changes: Array<{ stateKey: string, release: McuRelease, age: number, note: string }> = []

    for ( const [ key, release ] of observedByKey ) {
        const existing = previousByKey.get( key )
        const label = getReleaseLabel( release )

        if ( existing ) {
            const isSame = existing.date === release.date && existing.title === release.title
            // A day never turns back into a month, a year or nothing
            const losesPrecision = release.date.length < existing.date.length

            // A title that has come out keeps its date
            if ( isSame || losesPrecision || isSettledRelease( existing.date, state.today ) ) {
                continue
            }
        }

        const stateKey = `${ mcuReleasesStateKey }:${ key }`

        changes.push( {
            stateKey,
            release,
            age: state.observe( stateKey, `${ release.title } @ ${ release.date || 'no date' }` ),
            note: existing
                ? `${ label }: ${ existing.date || 'no date' } to ${ release.date }.`
                : `New: ${ label } (${ release.date || 'no date' }).`,
        } )
    }

    if ( changes.length > previous.releases.length * maximumChangedShare ) {
        return {
            data: previous,
            status: 'refused',
            notes: [ `${ changes.length } releases changed at once, which is too many to believe.` ],
        }
    }

    const isSettled = ( age: number ) => age >= confirmHours
    const isRoutine = changes.filter( ( { age } ) => isSettled( age ) ).length <= routineChanges
    const accepted = changes.filter( ( { age } ) => isRoutine ? isSettled( age ) : age >= slowConfirmHours )
    const acceptedByKey = new Map( accepted.map( ( { release } ) => [ getReleaseKey( release ), release ] ) )

    const releases: McuRelease[] = []
    const notes = accepted.map( ( { note } ) => note )
    let hasFlagChange = false

    for ( const existing of previous.releases ) {
        const key = getReleaseKey( existing )
        const replacement = acceptedByKey.get( key )

        if ( replacement ) {
            acceptedByKey.delete( key )
            releases.push( replacement )
            continue
        }

        const current = observedByKey.get( key )

        // The same film under a new name: the old row is gone and a new row has its exact date
        const isRenamed = !current && isExactDate( existing.date ) && Array.from( acceptedByKey.values() )
            .some( release => release.type === existing.type && release.date === existing.date )

        if ( isRenamed ) {
            notes.push( `${ getReleaseLabel( existing ) } was renamed.` )
            continue
        }

        const isConfirmed = !!current && current.date.length >= existing.date.length

        if ( isConfirmed || isSettledRelease( existing.date, state.today ) ) {
            hasFlagChange ||= !!existing.unconfirmedSince
            releases.push( withoutUnconfirmed( existing ) )
            continue
        }

        hasFlagChange ||= !existing.unconfirmedSince
        releases.push( { ...existing, unconfirmedSince: existing.unconfirmedSince || state.today } )
    }

    releases.push( ...acceptedByKey.values() )

    state.settle( `${ mcuReleasesStateKey }:`, accepted.map( ( { stateKey } ) => stateKey ) )

    const waiting = changes.filter( change => !accepted.includes( change ) )

    notes.push( ...waiting.map( ( { note } ) => `Waiting for a second look: ${ note }` ) )
    notes.push( ...releases
        .filter( release => release.unconfirmedSince )
        .map( release => `${ getReleaseLabel( release ) }: the source no longer gives ${ release.date }, since ${ release.unconfirmedSince }.` ) )

    if ( accepted.length === 0 && !hasFlagChange ) {
        return {
            data: previous,
            status: waiting.length > 0 ? 'waiting' : 'unchanged',
            notes,
        }
    }

    return {
        data: { ...base, releases },
        status: 'updated',
        notes,
    }
}

// Dates the source stopped backing drop out of the lists after two weeks,
// and return on their own if the source gives them again.
export function isBackedRelease ( release: McuRelease, today: string ) {
    return !release.unconfirmedSince || getDaysBetween( release.unconfirmedSince, today ) < unconfirmedGraceDays
}
