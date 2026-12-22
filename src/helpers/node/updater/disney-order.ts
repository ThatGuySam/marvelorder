import { createHash } from 'node:crypto'

import fs from 'fs-extra'
import { parseHTML } from 'linkedom'

import { storePath } from '~/src/config.ts'
import {
    getTitleKey,
    isPlainTitle,
} from '~/src/helpers/node/updater/title-key.ts'
import {
    confirmHours,
    slowConfirmHours,
    type UpdateState,
} from '~/src/helpers/node/updater/state.ts'

// Disney's own API answers "location.invalid" to servers, and its collection stopped
// at The Marvels. Wikipedia keeps a copy of the order shown on Disney+ and dates it.
export const disneyOrderPage = 'Marvel Cinematic Universe timeline'

export const disneyOrderPath = `${ storePath }/disney-plus-order.json`

export const disneyOrderStateKey = 'disney-order'

const captionPattern = /disney\+ complete timeline order/i

const minimumEntries = 60

// More added or moved titles than this in one go needs the slow confirmation.
const routineChanges = 5

// Never accept a list that lost more than this share of titles at once.
const maximumRemovedShare = 0.1

export interface OrderEntry {
    title: string
    season?: number
}

export interface DisneyOrder {
    source: string
    license: string
    acceptedAt: string
    entries: OrderEntry[]
}

export function getOrderEntryKey ( { title, season }: OrderEntry ) {
    return `${ getTitleKey( title ) }|${ season || '' }`
}

export function getOrderEntryLabel ( { title, season }: OrderEntry ) {
    return season ? `${ title }: Season ${ season }` : title
}

function parseEntryText ( text: string ): OrderEntry {
    const cleaned = text.replace( /\s+/g, ' ' ).trim()
    const seasonMatch = cleaned.match( /^(.+) seasons? (\d+)$/i )

    if ( seasonMatch ) {
        return {
            title: seasonMatch[ 1 ],
            season: Number( seasonMatch[ 2 ] ),
        }
    }

    return { title: cleaned }
}

function readListItems ( element: any ): OrderEntry[] {
    // Skip titles the page itself doubts, like "citation needed"
    const items = Array.from( element.querySelectorAll( 'ol > li' ) ).filter( ( item: any ) => !item.querySelector( '.Inline-Template' ) )

    return items.map( ( item: any ) => {
        const copy = item.cloneNode( true )

        // Footnote markers
        for ( const note of copy.querySelectorAll( 'sup, style' ) ) {
            note.remove()
        }

        return parseEntryText( copy.textContent )
    } )
}

export function parseDisneyOrder ( html: string, previousEntries: OrderEntry[] = [] ): OrderEntry[] {
    const { document } = parseHTML( `<!DOCTYPE html><html><body>${ html }</body></html>` )
    const tables = Array.from( document.querySelectorAll( 'table' ) ) as any[]

    let entries: OrderEntry[] = []

    const captionedTable = tables.find( table => captionPattern.test( table.querySelector( 'caption' )?.textContent || '' ) )

    if ( captionedTable ) {
        entries = readListItems( captionedTable )
    }
    else {
        // If the caption was reworded, the right table is still the one
        // that holds nearly every title we already have.
        const previousKeys = new Set( previousEntries.map( getOrderEntryKey ) )

        entries = tables
            .map( readListItems )
            .find( candidate => {
                const known = candidate.filter( entry => previousKeys.has( getOrderEntryKey( entry ) ) )

                return previousKeys.size > 0 && known.length >= previousKeys.size * ( 1 - maximumRemovedShare )
            } ) || []
    }

    if ( entries.length < minimumEntries ) {
        throw new Error( `found ${ entries.length } titles in the Disney+ order, expected at least ${ minimumEntries }` )
    }

    const seenKeys = new Set<string>()

    for ( const entry of entries ) {
        const key = getOrderEntryKey( entry )

        if ( !isPlainTitle( entry.title ) ) {
            throw new Error( 'the Disney+ order holds a title that is not a title' )
        }

        if ( seenKeys.has( key ) ) {
            throw new Error( `the Disney+ order lists "${ getOrderEntryLabel( entry ) }" twice` )
        }

        seenKeys.add( key )
    }

    return entries
}

function getLongestCommonRun ( listA: string[], listB: string[] ) {
    // Longest common subsequence, so one moved title counts as one move
    let previousRow = new Array( listB.length + 1 ).fill( 0 )

    for ( const itemA of listA ) {
        const row = [ 0 ]

        for ( const [ index, itemB ] of listB.entries() ) {
            row.push( itemA === itemB
                ? previousRow[ index ] + 1
                : Math.max( previousRow[ index + 1 ], row[ index ] ) )
        }

        previousRow = row
    }

    return previousRow[ listB.length ]
}

export function compareOrders ( previousEntries: OrderEntry[], nextEntries: OrderEntry[] ) {
    const previousKeys = previousEntries.map( getOrderEntryKey )
    const nextKeys = nextEntries.map( getOrderEntryKey )
    const added = nextEntries.filter( entry => !previousKeys.includes( getOrderEntryKey( entry ) ) )
    const removed = previousEntries.filter( entry => !nextKeys.includes( getOrderEntryKey( entry ) ) )
    const keptPrevious = previousKeys.filter( key => nextKeys.includes( key ) )
    const keptNext = nextKeys.filter( key => previousKeys.includes( key ) )

    return {
        added,
        removed,
        moved: keptPrevious.length - getLongestCommonRun( keptPrevious, keptNext ),
    }
}

// Names the title page an entry leads to, if there is one
export type FindPage = ( entry: OrderEntry ) => string | undefined

// A title that is missing upstream never disappears here by itself (ADR-001). It goes back to
// where it was. Only two things replace one: a show that is split into seasons or joined again,
// and a new name, in the same place, for the same title page.
function keepMissing ( previousEntries: OrderEntry[], observedEntries: OrderEntry[], findPage: FindPage ) {
    const previousKeys = new Set( previousEntries.map( getOrderEntryKey ) )
    const previousTitles = new Set( previousEntries.map( entry => getTitleKey( entry.title ) ) )
    const observedKeys = observedEntries.map( getOrderEntryKey )
    const newEntries = observedEntries.filter( entry => !previousKeys.has( getOrderEntryKey( entry ) ) )

    const entries = [ ...observedEntries ]
    const missing: OrderEntry[] = []
    const held: OrderEntry[] = []

    const isListed = ( entry: OrderEntry ) => observedKeys.includes( getOrderEntryKey( entry ) )

    // Everything new between the neighbors a title used to have
    const getNewcomers = ( index: number ) => {
        const before = previousEntries.slice( 0, index ).findLast( isListed )
        const after = previousEntries.slice( index + 1 ).find( isListed )
        const start = before ? observedKeys.indexOf( getOrderEntryKey( before ) ) + 1 : 0
        const end = after ? observedKeys.indexOf( getOrderEntryKey( after ) ) : observedKeys.length

        return observedEntries.slice( start, end ).filter( entry => newEntries.includes( entry ) )
    }

    const findReplacement = ( entry: OrderEntry, newcomers: OrderEntry[] ) => {
        const page = findPage( entry )

        return newEntries.find( other => getTitleKey( other.title ) === getTitleKey( entry.title )
            && ( entry.season ? !other.season : other.season === 1 ) )
            || newcomers.find( newcomer => !!page && findPage( newcomer ) === page )
    }

    // The entry that the next missing one belongs behind
    let anchor: OrderEntry | undefined

    for ( const [ index, entry ] of previousEntries.entries() ) {
        const newcomers = isListed( entry ) ? [] : getNewcomers( index )
        const current = isListed( entry ) ? entry : findReplacement( entry, newcomers )

        if ( current ) {
            anchor = current
            continue
        }

        // A name nobody knows, in the place of a missing title, may be that same title.
        // Showing both would be a guess, so it waits until it has a page.
        for ( const newcomer of newcomers ) {
            const isUnknown = !previousTitles.has( getTitleKey( newcomer.title ) ) && !findPage( newcomer )

            if ( isUnknown && entries.includes( newcomer ) ) {
                entries.splice( entries.indexOf( newcomer ), 1 )
                held.push( newcomer )
            }
        }

        const anchorKey = anchor && getOrderEntryKey( anchor )

        entries.splice( entries.findIndex( other => getOrderEntryKey( other ) === anchorKey ) + 1, 0, entry )
        missing.push( entry )
        anchor = entry
    }

    return { entries, missing, held }
}

export interface SourceDecision<T> {
    data: T
    status: 'updated' | 'unchanged' | 'waiting' | 'refused'
    notes: string[]
}

export function decideDisneyOrder (
    previous: DisneyOrder | null,
    observedEntries: OrderEntry[],
    state: UpdateState,
    findPage: FindPage = () => undefined,
): SourceDecision<DisneyOrder> {
    const base = {
        source: `https://en.wikipedia.org/wiki/${ disneyOrderPage.replaceAll( ' ', '_' ) }`,
        license: 'CC BY-SA 4.0',
        acceptedAt: state.today,
    }

    if ( !previous ) {
        return {
            data: { ...base, entries: observedEntries },
            status: 'updated',
            notes: [ `First snapshot with ${ observedEntries.length } entries.` ],
        }
    }

    const { entries, missing, held } = keepMissing( previous.entries, observedEntries, findPage )
    const { added, removed, moved } = compareOrders( previous.entries, entries )
    const lost = removed.length + missing.filter( entry => state.isNewlyMissing( disneyOrderStateKey, getOrderEntryKey( entry ) ) ).length

    if ( lost > previous.entries.length * maximumRemovedShare ) {
        return {
            data: previous,
            status: 'refused',
            notes: [ `Lost ${ lost } of ${ previous.entries.length } titles, which is too many to believe.` ],
        }
    }

    const getLabels = ( list: OrderEntry[] ) => list.map( getOrderEntryLabel ).join( ', ' )
    const notes = [
        state.noteMissing( disneyOrderStateKey, new Map( missing.map( entry => [ getOrderEntryKey( entry ), getOrderEntryLabel( entry ) ] ) ) ),
        held.length > 0 ? `Held back, because it may be another name for a title that is gone: ${ getLabels( held ) }.` : '',
        added.length > 0 ? `Added: ${ getLabels( added ) }.` : '',
        removed.length > 0 ? `Replaced: ${ getLabels( removed ) }.` : '',
        moved > 0 ? `Moved: ${ moved }.` : '',
    ].filter( Boolean )

    if ( added.length + removed.length + moved === 0 ) {
        state.settle( disneyOrderStateKey )

        return { data: previous, status: 'unchanged', notes }
    }

    const fingerprint = createHash( 'sha256' ).update( JSON.stringify( entries ) ).digest( 'hex' ).slice( 0, 16 )
    const age = state.observe( disneyOrderStateKey, fingerprint )
    const isRoutine = removed.length === 0 && added.length + moved <= routineChanges
    const requiredAge = isRoutine ? confirmHours : slowConfirmHours

    if ( age < requiredAge ) {
        return {
            data: previous,
            status: 'waiting',
            notes: [ ...notes, `Will publish once it has stayed the same for ${ requiredAge } hours (${ Math.floor( age ) } so far).` ],
        }
    }

    state.settle( disneyOrderStateKey, [ disneyOrderStateKey ] )

    return {
        data: { ...base, entries },
        status: 'updated',
        notes,
    }
}

export async function readDisneyOrder (): Promise<DisneyOrder | null> {
    return await fs.pathExists( disneyOrderPath ) ? fs.readJson( disneyOrderPath ) : null
}
