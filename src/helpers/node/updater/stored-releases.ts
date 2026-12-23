// src/json/releases.json holds the releases as the website shows them. The README and the pages
// that Netlify builds both read it, so they say the same as the website without asking it.

import { canonicalizeTimelineListings } from '~/src/helpers/node/timeline-matcher.ts'
import {
    ensureMappedListing,
    ensureMappedListings,
    type MappedListing,
} from '~/src/helpers/node/listing.ts'
import {
    isSeriesListing,
    makeListingFinder,
} from '~/src/helpers/node/updater/find-listing.ts'
import {
    getTitleId,
    makeReleaseId,
} from '~/src/helpers/node/updater/release-id.ts'
import {
    getPageId,
    type ResolvedRelease,
} from '~/src/helpers/node/updater/resolve-releases.ts'
import type { Listing } from '~/src/helpers/types.ts'

export const siteUrl = 'https://marvelorder.com'

// Our pages have a description of their own
export type StoredRelease = Omit<ResolvedRelease, 'description'>

export interface StoredReleases {
    releases: StoredRelease[]
}

// The website links to the pages it knew when its catalog was made. This keeps those links and
// fills in pages that were added, renamed or removed since.
function findPage ( release: StoredRelease, pages: MappedListing[], findListing: ReturnType<typeof makeListingFinder> ) {
    const linked = pages.find( page => release.url === `${ siteUrl }${ page.endpoint }` )

    if ( linked ) {
        return linked
    }

    const [ sameId ] = canonicalizeTimelineListings( pages.filter( page => getPageId( page ) === getTitleId( release.id ) ).map( page => page.sourceListing ) )

    if ( sameId ) {
        return ensureMappedListing( sameId )
    }

    const isSeries = release.type === 'tv'
    const sameName = findListing( {
        title: release.title,
        kind: isSeries ? 'series' : 'movie',
        // A page has the date of the first season
        date: release.season ? '' : release.date,
    } )

    return sameName && isSeriesListing( sameName ) === isSeries ? sameName : null
}

export function makeStoredReleases ( releases: ResolvedRelease[], listings: Listing[] ): StoredReleases {
    const pages = ensureMappedListings( listings )
    const findListing = makeListingFinder( listings )

    return {
        releases: releases.map( ( { description: _description, url: _url, editUrl: _editUrl, ...release } ) => {
            const page = findPage( { ...release, url: _url }, pages, findListing )

            return page
                ? {
                    ...release,
                    // The website may not know the page yet, and go by the name: title/zodiac
                    id: release.id.startsWith( 'title/' ) ? makeReleaseId( getPageId( page ), release.season ) : release.id,
                    url: `${ siteUrl }${ page.endpoint }`,
                    editUrl: page.githubEditUrl,
                }
                : release
        } ),
    }
}

// Titles without a page of ours, like Zodiac, still have one on the timeline
export function getReleaseUrl ( { id, slug, url }: Pick<StoredRelease, 'id' | 'slug' | 'url'> ) {
    const [ , title, season ] = id.split( '/' )

    return url || `${ siteUrl }/timeline/title/${ slug || [ title, season ].filter( Boolean ).join( '-' ) }/`
}
