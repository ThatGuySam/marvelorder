import disneyPlusOrder from '~/src/json/disney-plus-order.json' with { type: 'json' }
import mcuReleases from '~/src/json/mcu-releases.json' with { type: 'json' }
import tmdbReport from '~/src/json/tmdb-regression-report.json' with { type: 'json' }

import type { Listing } from '~/src/helpers/types.ts'

import { getDateString } from '~/src/helpers/listing.ts'
import {
    FilteredListings,
    isMCU,
} from '~/src/helpers/listing-filters.ts'
import {
    getHomepageSeasonObservations,
    getHomepageSeasonObservationsByTitle,
} from '~/src/helpers/node/homepage-season-labels.ts'
import { getAllListings } from '~/src/helpers/node/listing-files.ts'
import {
    getToday,
    makeReleaseOrder,
    withArtwork,
    withDate,
} from '~/src/helpers/node/release-pages.ts'
import { canonicalizeTimelineListings } from '~/src/helpers/node/timeline-matcher.ts'
import type { DisneyOrder } from '~/src/helpers/node/updater/disney-order.ts'
import type { McuReleases } from '~/src/helpers/node/updater/mcu-releases.ts'
import {
    makeInUniverseList,
    makeUnplacedList,
    type ListEntry,
} from '~/src/helpers/node/updater/readme-lists.ts'
import { getTitleKey } from '~/src/helpers/node/updater/title-key.ts'

const knownTitles = new Set( mcuReleases.releases.map( release => getTitleKey( release.title ) ) )

// A date that was still ahead when we last asked TMDB is a plan. Once it has passed, the release
// tables have to know the title too, or a rumor would show up as released.
export function isMoreThanAPlan ( listing: Listing ) {
    return getDateString( listing ) <= tmdbReport.generatedAt.slice( 0, 10 ) || knownTitles.has( getTitleKey( listing.title ) )
}

export async function getPublicMcuReleaseListings () {
    const allListings = await getAllListings()

    const filteredListings = new FilteredListings( {
        listings: allListings,
        initialFilters: new Map( [
            [ isMCU, true ],
        ] ),
        listingsSort: 'default',
    } )

    const mcuListings = canonicalizeTimelineListings( filteredListings.list.map( listing => listing.sourceListing ), {
        collapseUndatedTitles: true,
        sortByReleaseDate: true,
    } )

    return makeReleaseOrder( mcuListings.filter( isMoreThanAPlan ), allListings )
}

type SeasonObservations = Awaited<ReturnType<typeof getHomepageSeasonObservationsByTitle>>

function makeOrderCard ( entry: ListEntry, allListings: Listing[], seasons: SeasonObservations, note = '' ): Listing {
    const { title, season, listing } = entry
    const label = [ season, note ].filter( Boolean ).join( ' · ' )
    // Wikipedia's tables leave out shorts like I Am Groot. The archived spreadsheet has those.
    const date = entry.date || getHomepageSeasonObservations( { title: listing?.title || title }, seasons )
        .find( observation => observation.label === season )?.premiereDate

    const card: Listing = {
        // The rest of the timeline knows titles that have no page here
        ...( listing ? withArtwork( listing.sourceListing, allListings ) : { title, slug: title, original_language: 'en', pageUrl: '/timeline/' } ),
        // The position in the archived spreadsheet
        mcuTimelineOrder: undefined,
        isDisneyPlusOrdered: true,
        ...( label ? { homepageSeasonKey: season || 'unplaced', homepageSeasonLabel: label } : {} ),
    }

    // The page of a show has the date of its first season
    return season && date ? withDate( card, date ) : card
}

// The order on Disney+, the same one as in the README
export async function getPublicMcuTimelineListings ( {
    today = getToday(),
    order = disneyPlusOrder as DisneyOrder,
    releases = ( mcuReleases as McuReleases ).releases,
} = {} ) {
    const allListings = await getAllListings()
    const seasons = await getHomepageSeasonObservationsByTitle()

    return [
        ...makeInUniverseList( order, releases, allListings, today ).entries
            .map( entry => makeOrderCard( entry, allListings, seasons ) ),
        ...makeUnplacedList( order, releases, allListings, today ).entries
            .map( entry => makeOrderCard( entry, allListings, seasons, 'Not placed by Disney+ yet' ) ),
    ]
}
