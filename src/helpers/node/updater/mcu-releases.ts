import { parseHTML } from 'linkedom'

import type { SourceDecision } from '~/src/helpers/node/updater/disney-order.ts'
import {
    getDaysBetween,
    isExactDate,
    isFutureDate,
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

// How long we go on showing what the source has dropped or blurred
const graceDays = 14

const settledAfterDays = 30

// For a date that cannot be right
const neverHours = Number.POSITIVE_INFINITY

export type ReleaseType = 'film' | 'series' | 'special'

export interface McuRelease {
    title: string
    // "2", or a name for seasons that have one: "The Winter Soldier"
    season?: string
    type: ReleaseType
    // Empty until a date is announced
    date: string
    // Names it had before. They lead to its page and its corrections.
    formerly?: string[]
    // The day we took over the title, and the day we took over its date.
    // Neither is there for what was in the first snapshot.
    listedSince?: string
    datedSince?: string
    // Set while the source no longer gives the date above, with the year or month it still gives
    unconfirmedSince?: string
    vagueDate?: string
    // Set while the source does not list the title at all
    missingSince?: string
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

// Since when the source has not stood by the date we have
export function getDoubtSince ( { unconfirmedSince, missingSince }: McuRelease ) {
    return [ unconfirmedSince, missingSince ].filter( day => !!day ).sort()[ 0 ] || ''
}

// Out for real: the day came while the source still stood by it. A film that lost its date
// before that day was postponed, whatever date we have on file.
export function isReleased ( release: McuRelease, today: string ) {
    const doubtSince = getDoubtSince( release )

    return isExactDate( release.date ) && release.date <= today && !( doubtSince && doubtSince < release.date )
}

// Out for long enough that a new date would be a mistake, not a late postponement.
// A day we only heard of afterwards gets the same time from when we took it over.
export function isSettledRelease ( release: McuRelease, today: string ) {
    const lastNews = [ release.date, release.datedSince || '' ].sort()[ 1 ]

    return isReleased( release, today ) && getDaysBetween( lastNews, today ) > settledAfterDays
}

// A date the source stopped backing stays up for two weeks, but not past its own day.
// It returns on its own if the source gives it again.
export function isBackedRelease ( release: McuRelease, today: string ) {
    const doubtSince = getDoubtSince( release )

    return !doubtSince
        || isReleased( release, today )
        || ( getDaysBetween( doubtSince, today ) < graceDays && !( isExactDate( release.date ) && release.date <= today ) )
}

// The date to show: ours, or else what the source still says
export function getShownDate ( release: McuRelease, today: string ) {
    return isBackedRelease( release, today ) ? release.date : release.vagueDate || ''
}

// No longer listed by the source, and it was not out yet. Dropped, renamed, or never real.
// A title that was only there for a day or two does not get two more weeks.
export function isGoneRelease ( release: McuRelease, today: string ) {
    const { date, listedSince, missingSince } = release

    if ( !missingSince || isReleased( release, today ) ) {
        return false
    }

    const daysListed = listedSince ? getDaysBetween( listedSince, missingSince ) : graceDays

    return ( isExactDate( date ) && date <= today )
        || getDaysBetween( missingSince, today ) >= Math.min( graceDays, daysListed + 1 )
}

// Leaves out what is undefined, so the data looks the same as after a trip through JSON
function compact<T extends object> ( value: T ): T {
    return Object.fromEntries( Object.entries( value ).filter( ( [ , field ] ) => field !== undefined ) ) as T
}

// How long a new date has to hold still before we believe it
function getHoldHours ( existing: McuRelease | undefined, { date }: McuRelease, today: string ) {
    const isAhead = date === '' || isFutureDate( date, today )
    const shownDate = existing ? getShownDate( existing, today ) : ''

    // Ahead, or the day of a month or year we already had
    if ( isAhead || ( shownDate !== '' && date.startsWith( shownDate ) ) ) {
        return confirmHours
    }

    // It says the title is out. When we still wait for it, a day in the last month can be a
    // surprise, but one from long ago is a slip, like 2017 for 2027.
    const isStillAwaited = !!existing && ( existing.date === '' || isFutureDate( existing.date, today ) )
    const isLongAgo = !isExactDate( date ) || getDaysBetween( date, today ) > settledAfterDays

    return [ confirmHours, slowConfirmHours, neverHours ][ Number( isStillAwaited ) + Number( isLongAgo ) ]
}

// What we remember about a title when the source does not simply agree with us
function withDoubts ( existing: McuRelease, current: McuRelease | undefined, waiting: { holdHours: number } | undefined, today: string ) {
    const { unconfirmedSince, vagueDate, missingSince, ...known } = existing

    if ( isSettledRelease( existing, today ) ) {
        return compact( { ...known, missingSince: current ? undefined : missingSince || today } )
    }

    if ( !current ) {
        return compact( { ...known, unconfirmedSince, vagueDate, missingSince: missingSince || today } )
    }

    // Listed again, but that does not make the date good again
    const doubtSince = unconfirmedSince || missingSince

    if ( waiting?.holdHours === neverHours ) {
        return compact( { ...known, unconfirmedSince: doubtSince || today } )
    }

    // It has another date, which waits for a second look
    if ( waiting ) {
        return compact( { ...known, unconfirmedSince: doubtSince, vagueDate } )
    }

    return current.date.length < existing.date.length
        ? compact( { ...known, unconfirmedSince: doubtSince || today, vagueDate: current.date || undefined } )
        : known
}

const trailingNumberPattern = /-\d+$/

// "Black Panther III" and "Black Panther: Kingdom of Wakanda", but not "Black Panther 4"
function isLongerName ( oldKey: string, newKey: string ) {
    const words = newKey.split( '-' )

    return !trailingNumberPattern.test( newKey )
        && oldKey.replace( trailingNumberPattern, '' ).split( '-' ).every( word => words.includes( word ) )
}

// Whether a new title is an old one under another name. When in doubt it is not: showing both
// for two weeks does less harm than giving one film the page of another.
function isNewNameOf ( gone: McuRelease, release: McuRelease, today: string ) {
    const [ oldKey, newKey ] = [ getTitleKey( gone.title ), getTitleKey( release.title ) ]
    const isNew = !!release.listedSince && !release.missingSince && !release.formerly
        && getDaysBetween( release.listedSince, gone.missingSince || today ) <= graceDays
        && getDaysBetween( release.listedSince, today ) <= graceDays

    if ( !isNew || release.type !== gone.type ) {
        return false
    }

    const hasSameDate = gone.date !== '' && gone.date === release.date

    // The same show with another label on the season
    if ( oldKey === newKey ) {
        return hasSameDate && !isReleased( gone, today )
    }

    // Half the films to come share a year, but not a day
    return release.season === gone.season
        && ( ( hasSameDate && isExactDate( gone.date ) ) || ( isLongerName( oldKey, newKey ) && !isReleased( gone, today ) ) )
}

// Joins a title that left the source with the new one that took its place, so it keeps its page
function joinRenamed ( releases: McuRelease[], today: string ) {
    const gone = releases.filter( release => release.missingSince )
    const newNames = new Map<McuRelease, McuRelease>()

    for ( const release of gone ) {
        const candidates = releases.filter( other => isNewNameOf( release, other, today ) )
        const isTaken = candidates.length === 1 && gone.some( other => other !== release && isNewNameOf( other, candidates[ 0 ], today ) )

        if ( candidates.length === 1 && !isTaken ) {
            newNames.set( release, candidates[ 0 ] )
        }
    }

    const replaced = new Set( newNames.values() )

    return {
        releases: releases.filter( release => !replaced.has( release ) ).map( ( release ) => {
            const newName = newNames.get( release )

            if ( !newName ) {
                return release
            }

            const isSameTitle = getTitleKey( release.title ) === getTitleKey( newName.title )

            return compact( {
                ...newName,
                formerly: isSameTitle ? release.formerly : [ ...( release.formerly || [] ), release.title ],
                datedSince: newName.date === release.date ? release.datedSince : newName.datedSince,
            } )
        } ),
        notes: Array.from( newNames, ( [ release, newName ] ) => `${ getReleaseLabel( release ) } is now called ${ getReleaseLabel( newName ) }.` ),
    }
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
    // What has been gone for longer was already counted once
    const missing = previous.releases.filter( release => !release.missingSince && !observedByKey.has( getReleaseKey( release ) ) )

    if ( missing.length > previous.releases.length * maximumMissingShare ) {
        return {
            data: previous,
            status: 'refused',
            notes: [ `Lost ${ missing.length } of ${ previous.releases.length } releases, which is too many to believe.` ],
        }
    }

    // Collect what is new or different, and how long it has been so
    const changes: Array<{ stateKey: string, release: McuRelease, age: number, holdHours: number, note: string }> = []

    for ( const [ key, release ] of observedByKey ) {
        const existing = previousByKey.get( key )
        const label = getReleaseLabel( release )

        if ( existing ) {
            const isSame = existing.date === release.date && existing.title === release.title
            // A day never turns back into its own month, its own year or nothing.
            // Another month or year is news, like any other date.
            const isBlurred = release.date.length < existing.date.length && existing.date.startsWith( release.date )

            // A title that has come out keeps its date
            if ( isSame || isBlurred || isSettledRelease( existing, state.today ) ) {
                continue
            }
        }

        const stateKey = `${ mcuReleasesStateKey }:${ key }`

        changes.push( {
            stateKey,
            release,
            age: state.observe( stateKey, `${ release.title } @ ${ release.date || 'no date' }` ),
            holdHours: getHoldHours( existing, release, state.today ),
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

    const held = changes.filter( ( { age, holdHours } ) => age >= holdHours )
    const accepted = held.length <= routineChanges ? held : held.filter( ( { age } ) => age >= slowConfirmHours )
    const acceptedByKey = new Map( accepted.map( ( { release } ) => [ getReleaseKey( release ), release ] ) )
    const changesByKey = new Map( changes.map( change => [ getReleaseKey( change.release ), change ] ) )

    const known = previous.releases.map( ( existing ) => {
        const key = getReleaseKey( existing )
        const { formerly, listedSince, datedSince } = existing
        const release = acceptedByKey.get( key )

        return release
            ? compact( { ...release, formerly, listedSince, datedSince: release.date === existing.date ? datedSince : state.today } )
            : withDoubts( existing, observedByKey.get( key ), changesByKey.get( key ), state.today )
    } )
    const added = accepted
        .filter( ( { release } ) => !previousByKey.has( getReleaseKey( release ) ) )
        .map( ( { release } ) => ( { ...release, listedSince: state.today, datedSince: state.today } ) )
    const { releases, notes: renames } = joinRenamed( [ ...known, ...added ], state.today )
    const notes = [ ...accepted.map( ( { note } ) => note ), ...renames ]

    state.settle( `${ mcuReleasesStateKey }:`, accepted.map( ( { stateKey } ) => stateKey ) )

    const waiting = changes.filter( change => !accepted.includes( change ) )

    notes.push( ...waiting.map( ( { holdHours, note } ) => `${ holdHours === neverHours ? 'Not believed, because it is long past' : 'Waiting for a second look' }: ${ note }` ) )
    notes.push( ...releases
        .filter( release => getDoubtSince( release ) && !isReleased( release, state.today ) )
        .map( release => release.missingSince
            ? `${ getReleaseLabel( release ) }: the source no longer lists it, since ${ release.missingSince }.`
            : `${ getReleaseLabel( release ) }: the source no longer gives ${ release.date || 'no date' }, since ${ release.unconfirmedSince }.` ) )

    if ( accepted.length === 0 && JSON.stringify( releases ) === JSON.stringify( previous.releases ) ) {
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
