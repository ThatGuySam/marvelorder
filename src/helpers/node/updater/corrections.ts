// Hand-checked corrections, all in src/json/release-corrections.json. Each one names its
// release (see release-id.ts), the page that proves it and the day someone read that page.
//
//   id, season        which release. Leave season out for films and first seasons.
//   titleIncludes     only for pages with this name, because TMDB numbers get reused
//   titleEquals       the same, for the whole name
//   title, slug       the name to show and its address on the timeline
//   date              2028-05-05, 2028-05, 2028, or empty when there is no date
//   replaces          a wrong date the source gives, to overrule it however often it returns
//   status, archived  a label, and whether the project is off the schedule
//   description       text for the title
//   source, checked   the page that proves it, and the day it was read
//
// When a correction and the source disagree:
//
//   1. The correction beats silence, and every name and date the source already had on the day
//      it was checked. Only a more exact date that fits stays: 2028-07-28 over 2028. To go back
//      to just the year, name the day in "replaces".
//   2. A name or date the source takes up later is news. It wins, and the run reports the
//      correction as outdated. No correction can hold a title back for good.

import rawCorrections from '~/src/json/release-corrections.json' with { type: 'json' }

import {
    getDaysBetween,
    isExactDate,
    isReleaseDate,
    sameReleaseDays,
} from '~/src/helpers/node/updater/release-date.ts'
import { makeReleaseId } from '~/src/helpers/node/updater/release-id.ts'
import { isPlainTitle } from '~/src/helpers/node/updater/title-key.ts'

export interface ReleaseCorrection {
    id: string
    season?: string
    titleIncludes?: string
    titleEquals?: string
    title?: string
    slug?: string
    date?: string
    replaces?: string
    status?: string
    archived?: boolean
    description?: string
    source: string
    checked: string
}

type FieldCheck = ( value: unknown ) => boolean

const isText: FieldCheck = value => typeof value === 'string' && value.length > 0 && value.length <= 600 && !/[<>]/.test( value )
const matches = ( pattern: RegExp ): FieldCheck => value => typeof value === 'string' && pattern.test( value )

const requiredFields: Record<string, FieldCheck> = {
    id: matches( /^(?:(?:movie|tv)\/\d+|title\/[a-z0-9-]+)$/ ),
    source: value => matches( /^https:\/\/[^\s<>"]+$/ )( value ) && URL.canParse( String( value ) ),
    checked: value => typeof value === 'string' && isExactDate( value ),
}

const optionalFields: Record<string, FieldCheck> = {
    season: value => typeof value === 'string' && ( /^\d+$/.test( value ) || isPlainTitle( value ) ),
    titleIncludes: matches( /^[a-z0-9 ]+$/ ),
    titleEquals: matches( /^[a-z0-9 ]+$/ ),
    title: value => typeof value === 'string' && isPlainTitle( value ),
    slug: matches( /^[a-z0-9-]+$/ ),
    date: value => value === '' || ( typeof value === 'string' && isReleaseDate( value ) ),
    replaces: value => typeof value === 'string' && isReleaseDate( value ),
    status: isText,
    archived: value => typeof value === 'boolean',
    description: isText,
}

// Reads the corrections file, from this checkout or fetched from GitHub.
// Throws on anything odd, so a slip in the file never reaches a page.
export function parseCorrections ( data: unknown ): ReleaseCorrection[] {
    const list = ( data as { corrections?: unknown } | null )?.corrections

    if ( !Array.isArray( list ) || list.length > 500 ) {
        throw new Error( 'the corrections file has no list of corrections' )
    }

    const seenIds = new Set<string>()

    for ( const [ index, correction ] of list.entries() ) {
        const fields = Object.entries( Object( correction ) )
        const name = `correction ${ index + 1 } (${ correction?.id })`

        for ( const field of Object.keys( requiredFields ) ) {
            if ( !( field in Object( correction ) ) ) {
                throw new Error( `${ name } has no ${ field }` )
            }
        }

        for ( const [ field, value ] of fields ) {
            const check = requiredFields[ field ] || optionalFields[ field ]

            if ( !check?.( value ) ) {
                throw new Error( `${ name } has a ${ field } that cannot be used` )
            }
        }

        const releaseId = makeReleaseId( correction.id, correction.season )

        if ( seenIds.has( releaseId ) ) {
            throw new Error( `${ name } is there twice` )
        }

        seenIds.add( releaseId )
    }

    return list
}

export const checkedInCorrections = parseCorrections( rawCorrections )

export function isCorrectionFor ( { titleIncludes, titleEquals }: ReleaseCorrection, title = '' ) {
    const normalizedTitle = title.toLowerCase().replace( /[^a-z0-9]+/g, ' ' ).trim()

    return ( !titleIncludes || normalizedTitle.includes( titleIncludes ) )
        && ( !titleEquals || normalizedTitle === titleEquals )
}

export interface PickedDate {
    date: string
    // The correction still holds. When it does not, its status and description go too.
    isCorrected: boolean
}

// The date to show, by the rules at the top of this file.
// datedSince is the day the source's date was taken over, or empty for the first snapshot.
export function pickDate ( sourceDate: string, correction?: Pick<ReleaseCorrection, 'date' | 'replaces' | 'checked'>, datedSince = '' ): PickedDate {
    const correctedDate = correction?.date

    if ( !correction || correctedDate === undefined ) {
        return { date: sourceDate, isCorrected: !!correction }
    }

    const isVaguer = correctedDate !== '' && sourceDate.startsWith( correctedDate )
    const isCorrected = [ '', correctedDate, correction.replaces ].includes( sourceDate )
        || ( !isVaguer && correction.checked >= datedSince )

    return { date: isCorrected ? correctedDate : sourceDate, isCorrected }
}

// The same choice for a date from our own title pages, which comes from TMDB. TMDB often gives
// another country's day, and old placeholders, so only two of its dates beat a correction:
// a day inside a window we only have as a month or year, and a real postponement.
export function pickPageDate ( pageDate: string, { date, checked }: Pick<ReleaseCorrection, 'date' | 'checked'> ) {
    if ( date === undefined ) {
        return pageDate
    }

    if ( date === '' || !isExactDate( pageDate ) ) {
        return date
    }

    const isInsideWindow = !isExactDate( date ) && pageDate.startsWith( date )
    // Not for a date someone checked after it had passed. That one is final.
    const isPostponed = checked < date && pageDate > date && getDaysBetween( pageDate, date ) > sameReleaseDays

    return isInsideWindow || isPostponed ? pageDate : date
}
