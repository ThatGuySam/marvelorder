// The timeline's catalog: the rows in preview/site/data.json, which are the website.
// They are a snapshot from the last build. This puts newer release data on top of them.
//
// Uses relative imports only, and only of modules that do the same,
// so Node can load it for the checks in preview/ without a bundler.

import {
    isExactDate,
    isFutureDate,
} from './release-date.ts'
import {
    getTitleId,
    makeIdSlug,
    makeReleaseId,
} from './release-id.ts'
import type { ResolvedRelease } from './resolve-releases.ts'
import type { Listing } from '../../types.ts'

export interface CatalogRow {
    // "movie/1738010", or "title/zodiac" for a title without a TMDB number
    tmdb: string
    title: string
    // "Season 2", or a name
    season?: string
    type: string
    date: string
    phase: number
    mcu: boolean
    url: string
    slug: string
    logo: string
    description?: string
    status?: string
    archived?: boolean
    source?: string
    checked?: string
    [ field: string ]: unknown
}

export const phaseStarts = [
    '2008-04',
    '2013-04',
    '2016-04',
    '2021',
    '2023',
    '2025-07',
]

// Undated titles wait in Upcoming (7). Everything from 2028 on is in Mutant Saga (8).
export function getPhase ( date: string ) {
    if ( !date ) {
        return 7
    }

    return date >= '2028' ? 8 : phaseStarts.filter( start => date >= start ).length
}

// Never drop more than this share of the titles still to come
const maximumRemovedShare = 1 / 3

function getSeason ( { season = '' }: Pick<CatalogRow, 'season'> ) {
    return season.match( /^Season (\d+)$/ )?.[ 1 ] || season
}

export function getSeasonLabel ( season: string ) {
    return /^\d+$/.test( season ) ? `Season ${ season }` : season
}

export function getRowId ( row: Pick<CatalogRow, 'tmdb' | 'season'> ) {
    return makeReleaseId( row.tmdb, getSeason( row ) )
}

function getPageSlug ( url: string ) {
    return new URL( url ).pathname.split( '/' ).filter( Boolean ).pop() || ''
}

// Seasons share the page of their show, so the season is part of the address
export function makeRowSlug ( url: string, season?: string ) {
    return [ getPageSlug( url ), season && makeIdSlug( season ) ].filter( Boolean ).join( '-' )
}

// The same order the build uses. A year comes before the months in it, undated titles come last.
export function sortRows<Row extends Pick<CatalogRow, 'date'>> ( rows: Row[] ) {
    return [ ...rows ].sort( ( { date: dateA }, { date: dateB } ) => {
        const [ valueA, valueB ] = [ dateA || 'z', dateB || 'z' ]

        return valueA === valueB ? 0 : ( valueA < valueB ? -1 : 1 )
    } )
}

// Leaves out what is undefined, so rows look the same as after a trip through JSON
function compact<T extends object> ( row: T ): T {
    return Object.fromEntries( Object.entries( row ).filter( ( [ , value ] ) => value !== undefined ) ) as T
}

function getReleaseFields ( release: ResolvedRelease ) {
    return {
        title: release.title,
        season: release.season && getSeasonLabel( release.season ),
        date: release.date,
        phase: getPhase( release.date ),
        source: release.source,
        // Gone unless the release still has them. "2028 window" is wrong next to a day.
        status: release.status,
        checked: release.checked,
        archived: release.state === 'shelved' || undefined,
    }
}

function updateRow<Row extends CatalogRow> ( row: Row, release: ResolvedRelease ): Row {
    const isSame = row.title === release.title
        && getSeason( row ) === ( release.season || '' )
        && row.date === release.date
        && !!row.archived === ( release.state === 'shelved' )
        && ( !release.status || row.status === release.status )

    return isSame ? row : compact( {
        ...row,
        ...getReleaseFields( release ),
        description: release.description || row.description,
    } )
}

function makeRow<Row extends CatalogRow> ( release: ResolvedRelease, rows: Row[] ): Row {
    const titleId = getTitleId( release.id )
    // Empty for a first season, which may get its label later. Its address stays the same.
    const seasonSlug = release.id.split( '/' )[ 2 ] || ''
    const show = rows.filter( row => row.tmdb === titleId )
    // The newest season that has artwork
    const sibling = show.findLast( row => row.logo ) || show.at( -1 )
    const pageUrl = sibling?.url || release.url

    // A season reuses its show. The trailer belongs to one season, so it stays behind.
    const { trailer: _trailer, ...shared }: Partial<CatalogRow> = sibling || {
        tmdb: titleId,
        editUrl: release.editUrl,
        type: release.type,
        mcu: release.mcu,
        url: release.url || release.source,
        logo: '',
    }

    return compact( {
        ...shared,
        ...getReleaseFields( release ),
        description: release.description || shared.description || '',
        slug: release.slug || [ pageUrl ? getPageSlug( pageUrl ) : titleId.split( '/' )[ 1 ], seasonSlug ].filter( Boolean ).join( '-' ),
    } ) as Row
}

function withUniqueSlugs<Row extends CatalogRow> ( rows: Row[], additions: Row[] ) {
    const slugs = new Set( rows.map( row => row.slug ) )

    return additions.map( ( row ) => {
        let slug = row.slug

        for ( let count = 2; slugs.has( slug ); count++ ) {
            slug = `${ row.slug }-${ count }`
        }

        slugs.add( slug )

        return slug === row.slug ? row : { ...row, slug }
    } )
}

// Puts the resolved releases on top of the snapshot.
//
// - A row that was already out when the snapshot was taken never changes or goes away.
// - A row that already agrees stays the same object.
// - A row that was still to come goes away once nothing speaks for it any more: not the source,
//   not a correction, not our pages. If that is true of many rows at once something is wrong
//   with the list, so they all stay.
// - The same input always gives the same rows, and an empty list gives the snapshot itself.
export function applyReleases<Row extends CatalogRow> ( rows: Row[], releases: ResolvedRelease[], snapshotDate: string ): Row[] {
    if ( releases.length === 0 ) {
        return rows
    }

    const isSettled = ( date: string ) => isExactDate( date ) && date <= snapshotDate
    const releasesById = new Map( releases.map( release => [ release.id, release ] ) )
    const knownIds = new Set( rows.map( getRowId ) )

    const open = rows.filter( row => !isSettled( row.date ) )
    const abandoned = open.filter( row => !releasesById.has( getRowId( row ) ) )
    const removed = new Set( abandoned.length <= open.length * maximumRemovedShare ? abandoned : [] )

    const updated = rows
        .filter( row => !removed.has( row ) )
        .map( ( row ) => {
            const release = releasesById.get( getRowId( row ) )

            return release && !isSettled( row.date ) ? updateRow( row, release ) : row
        } )

    const additions = releases
        .filter( release => !knownIds.has( release.id ) && !isSettled( release.date ) && release.state !== 'shelved' )
        .map( release => makeRow( release, rows ) )

    if ( additions.length === 0 && updated.length === rows.length && updated.every( ( row, index ) => row === rows[ index ] ) ) {
        return rows
    }

    return sortRows( [ ...updated, ...withUniqueSlugs( rows, additions ) ] )
}

// What the website shows as coming, in the words of the resolved list, to compare the two
export function getCatalogUpcoming ( rows: CatalogRow[], today: string ) {
    return rows
        .filter( row => !row.archived && ( row.date === '' || isFutureDate( row.date, today ) ) )
        .map( ( row ) => {
            const season = getSeason( row )

            return { id: getRowId( row ), title: row.title, ...( season ? { season } : {} ), date: row.date }
        } )
}

// The catalog as title pages, for resolveReleases() where our Markdown pages are out of reach
export function catalogToListings ( rows: CatalogRow[] ): Listing[] {
    const pages = new Map<string, CatalogRow>()

    for ( const row of rows ) {
        const isPage = /^(?:movie|tv)\/\d+$/.test( row.tmdb ) && !row.season?.replace( 'Season 1', '' )

        if ( isPage && !pages.has( row.tmdb ) ) {
            pages.set( row.tmdb, row )
        }
    }

    return Array.from( pages.values(), ( row ) => {
        const [ type, id ] = row.tmdb.split( '/' )

        return {
            id: Number( id ),
            title: row.title,
            slug: getPageSlug( row.url ).replace( new RegExp( `-${ id }$` ), '' ),
            original_language: 'en',
            description: row.description,
            tags: [ type, ...( row.mcu ? [ 'company-420' ] : [] ) ],
            logo_on_black: row.logo,
            ...( type === 'tv' ? { type, first_air_date: row.date } : { release_date: row.date } ),
        }
    } )
}
