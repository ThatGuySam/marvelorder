import type { Listing } from '~/src/helpers/types.ts'

import {
    getDateString,
    hasLogo,
} from '~/src/helpers/listing.ts'
import { makeSlug } from '~/src/helpers/node/listing.ts'
import { byDefaultListingSort } from '~/src/helpers/sort.ts'

const preciseDatePattern = /^\d{4}-\d{2}-\d{2}$/
const yearMonthPattern = /^\d{4}-\d{2}$/
const yearOnlyPattern = /^\d{4}$/
const seasonPattern = /^(winter|spring|summer|fall)\s+(\d{4})$/i

const seasonMonths = new Map( [
    [ 'winter', '11' ],
    [ 'spring', '04' ],
    [ 'summer', '08' ],
    [ 'fall', '09' ],
] )

const blockedPrimaryTitlePrefixes = new Set( [
    'assembled',
    'the-making-of',
    'making-of',
    'marvel-studios-assembled',
    'question-everything',
    'a-fans-guide-to',
    'marvel-101',
    'marvel-studios-legends',
    'behind-the-scenes',
    'disney-gallery',
] )
const placeholderTimelineTitlePattern = /^(?:untitled\b|(?:avengers|black panther|doctor strange|spider-man|thor)\s+[ivx0-9]+(?:\s+film)?$)/i

function stripMarvelPrefixForMatching ( slug: string ) {
    let workingSlug = slug

    workingSlug = workingSlug.replace( /^a-marvel-studios-special-presentation-/, '' )
    workingSlug = workingSlug.replace( /^marvel-studios-special-presentation-/, '' )
    workingSlug = workingSlug.replace( /^marvel-one-shot-/, '' )
    workingSlug = workingSlug.replace( /^marvel-studios-/, '' )
    workingSlug = workingSlug.replace( /^marvels-/, '' )

    return workingSlug
}

function dedupeTags ( tags: string[] = [] ) {
    return Array.from( new Set( tags ) )
}

function getPrimaryMatchBlockReason ( listing: Pick<Listing, 'title' | 'tags' | 'description' | 'overview'> ) {
    if ( typeof listing?.title !== 'string' || listing.title.trim().length === 0 ) {
        return 'missing-title'
    }

    const normalizedTitle = normalizeTitleForTimelineMatch( listing.title )

    for ( const blockedPrefix of blockedPrimaryTitlePrefixes ) {
        if ( normalizedTitle.startsWith( blockedPrefix ) ) {
            return `blocked-title:${ blockedPrefix }`
        }
    }

    if ( Array.isArray( listing.tags ) && listing.tags.includes( 'doc' ) ) {
        return 'doc-tag'
    }

    return ''
}

function getListingCompletenessScore ( listing: Listing ) {
    let score = 0

    if ( hasLogo( listing ) ) {
        score += 40
    }

    if ( listing.type === 'tv' ) {
        score += 20
    }

    if ( Array.isArray( listing.tags ) ) {
        if ( listing.tags.includes( 'tv' ) ) {
            score += 12
        }

        if ( listing.tags.includes( 'movie' ) ) {
            score += 8
        }

        if ( listing.tags.includes( 'company-420' ) ) {
            score += 4
        }
    }

    if ( typeof listing.first_air_date === 'string' ) {
        score += 10
    }

    if ( typeof listing.release_date === 'string' ) {
        score += 8
    }

    if ( listing.watchLinks ) {
        score += 3
    }

    if ( Array.isArray( listing.origin_country ) && listing.origin_country.length > 0 ) {
        score += 2
    }

    if ( typeof listing.backdrop_path === 'string' && listing.backdrop_path.length > 0 ) {
        score += 2
    }

    if ( typeof listing.poster_path === 'string' && listing.poster_path.length > 0 ) {
        score += 2
    }

    if ( typeof listing.description === 'string' && listing.description.length > 0 ) {
        score += 1
    }

    if ( typeof listing.overview === 'string' && listing.overview.length > 0 ) {
        score += 1
    }

    if ( typeof listing.vote_average === 'number' ) {
        score += Math.max( 0, Math.min( listing.vote_average, 10 ) )
    }

    if ( placeholderTimelineTitlePattern.test( listing.title || '' ) ) {
        score -= 1_000
    }

    return score
}

function getMediaTypeFlags ( listing: Listing ) {
    const tags = new Set( listing.tags || [] )

    const isTv = listing.media_type === 'tv' || listing.type === 'tv' || tags.has( 'tv' ) || typeof listing.first_air_date === 'string'
    const isMovie = listing.media_type === 'movie' || tags.has( 'movie' ) || typeof listing.release_date === 'string'

    return {
        isTv,
        isMovie,
    }
}

function getTimelineMediaTypeKey ( listing: Listing ) {
    const {
        isMovie,
        isTv,
    } = getMediaTypeFlags( listing )

    if ( listing.media_type === 'tv' || listing.type === 'tv' || ( isTv && !isMovie ) ) {
        return 'tv'
    }

    if ( listing.media_type === 'movie' || ( isMovie && !isTv ) ) {
        return 'movie'
    }

    return 'unknown'
}

export function normalizeTitleForTimelineMatch ( title: string ) {
    const slug = makeSlug(
        title
            .replaceAll( '™', '' )
            .replaceAll( '’', '\'' )
            .replaceAll( '&', ' and ' ),
    )

    return stripMarvelPrefixForMatching( slug )
}

export function getPreciseDateMatchValue ( date: string ) {
    const trimmedDate = date.trim()

    if ( preciseDatePattern.test( trimmedDate ) ) {
        return trimmedDate
    }

    return ''
}

export function getTimelineMonthMatchValue ( date: string ) {
    const trimmedDate = date.trim()

    if ( preciseDatePattern.test( trimmedDate ) ) {
        return trimmedDate.slice( 0, 7 )
    }

    if ( yearMonthPattern.test( trimmedDate ) ) {
        return trimmedDate
    }

    if ( yearOnlyPattern.test( trimmedDate ) ) {
        return ''
    }

    const seasonMatch = trimmedDate.match( seasonPattern )

    if ( seasonMatch ) {
        const [
            ,
            seasonName,
            year,
        ] = seasonMatch
        const month = seasonMonths.get( seasonName.toLowerCase() )

        return month ? `${ year }-${ month }` : ''
    }

    return ''
}

export function isPrimaryTimelineCandidate ( listing: Pick<Listing, 'title' | 'tags' | 'description' | 'overview'> ) {
    return getPrimaryMatchBlockReason( listing ).length === 0
}

export function getCanonicalTimelineListingKey ( listing: Listing, {
    collapseUndatedTitles = false,
}: {
    collapseUndatedTitles?: boolean
} = {} ) {
    const titleKey = normalizeTitleForTimelineMatch( listing.title || '' )
    const dateKey = getPreciseDateMatchValue( getDateString( listing ) ) || getTimelineMonthMatchValue( getDateString( listing ) )

    if ( titleKey.length > 0 && typeof listing.mcuTimelineOrder === 'number' ) {
        return `${ titleKey }|timeline:${ listing.mcuTimelineOrder }`
    }

    if ( titleKey.length > 0 && dateKey.length > 0 ) {
        return `${ titleKey }|${ dateKey }`
    }

    if ( collapseUndatedTitles && titleKey.length > 0 ) {
        return `${ titleKey }|undated`
    }

    return `listing:${ listing.id || listing.slug || titleKey }`
}

export function mergeCanonicalListingGroup ( listings: Listing[], {
    preferLatestDate = false,
}: {
    preferLatestDate?: boolean
} = {} ) {
    if ( listings.length === 1 ) {
        return listings[ 0 ]
    }

    const sortedListings = [ ...listings ].sort( ( listingA, listingB ) => {
        const listingDateA = Date.parse( getDateString( listingA ) )
        const listingDateB = Date.parse( getDateString( listingB ) )

        if ( preferLatestDate && Number.isFinite( listingDateA ) && Number.isFinite( listingDateB ) && listingDateA !== listingDateB ) {
            return listingDateB - listingDateA
        }

        if ( preferLatestDate && !Number.isFinite( listingDateA ) && Number.isFinite( listingDateB ) ) {
            return 1
        }

        if ( preferLatestDate && Number.isFinite( listingDateA ) && !Number.isFinite( listingDateB ) ) {
            return -1
        }

        return getListingCompletenessScore( listingB ) - getListingCompletenessScore( listingA )
    } )

    const [
        primaryListing,
        ...otherListings
    ] = sortedListings

    const mergedListing: Listing = {
        ...primaryListing,
        tags: dedupeTags( primaryListing.tags ),
    }

    for ( const listing of otherListings ) {
        if ( !mergedListing.logo_on_black && listing.logo_on_black ) {
            mergedListing.logo_on_black = listing.logo_on_black
        }

        if ( typeof mergedListing.mcuTimelineOrder !== 'number' && typeof listing.mcuTimelineOrder === 'number' ) {
            mergedListing.mcuTimelineOrder = listing.mcuTimelineOrder
        }

        if ( !mergedListing.type && listing.type ) {
            mergedListing.type = listing.type
        }

        if ( !mergedListing.release_date && listing.release_date ) {
            mergedListing.release_date = listing.release_date
        }

        if ( !mergedListing.first_air_date && listing.first_air_date ) {
            mergedListing.first_air_date = listing.first_air_date
        }

        if ( !mergedListing.description && listing.description ) {
            mergedListing.description = listing.description
        }

        if ( !mergedListing.overview && listing.overview ) {
            mergedListing.overview = listing.overview
        }

        if ( !mergedListing.backdrop_path && listing.backdrop_path ) {
            mergedListing.backdrop_path = listing.backdrop_path
        }

        if ( !mergedListing.poster_path && listing.poster_path ) {
            mergedListing.poster_path = listing.poster_path
        }

        if ( !mergedListing.watchLinks && listing.watchLinks ) {
            mergedListing.watchLinks = listing.watchLinks
        }

        mergedListing.tags = dedupeTags( [
            ...( mergedListing.tags || [] ),
            ...( listing.tags || [] ),
        ] )
    }

    return mergedListing
}

export function canonicalizeTimelineListings ( listings: Listing[], options: {
    collapseUndatedTitles?: boolean
    sortByReleaseDate?: boolean
} = {} ) {
    const groupedListings = new Map<string, Listing[]>()

    for ( const listing of listings ) {
        const key = typeof listing.id === 'number'
            ? `${ getTimelineMediaTypeKey( listing ) }:id:${ listing.id }`
            : getCanonicalTimelineListingKey( listing, options )
        const existingGroup = groupedListings.get( key ) || []

        groupedListings.set( key, [
            ...existingGroup,
            listing,
        ] )
    }

    const idCollapsedListings = Array.from( groupedListings.values(), ( group ) => mergeCanonicalListingGroup( group, {
        preferLatestDate: true,
    } ) )
    const canonicalGroups = new Map<string, Listing[]>()

    for ( const listing of idCollapsedListings ) {
        const key = getCanonicalTimelineListingKey( listing, options )
        const existingGroup = canonicalGroups.get( key ) || []

        canonicalGroups.set( key, [
            ...existingGroup,
            listing,
        ] )
    }

    const canonicalListings = Array.from( canonicalGroups.values(), ( group ) => mergeCanonicalListingGroup( group ) )

    if ( options.sortByReleaseDate ) {
        canonicalListings.sort( byDefaultListingSort )
    }

    return canonicalListings
}
