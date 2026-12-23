// Example - /.netlify/functions/tmdb-image/kbYbZR4FgcLTfI6HT2hiEqoPvr9.webp
type TMDBImageFunctionUrl = `${ string }/tmdb-image/${ string }`

// Example - /.netlify/functions/fanart/astonishing-x-men-dangerous-5e7124ec3c5d1.png
type FanartImageFunctionUrl = `${ string }/fanart/${ string }`

type ImageFunctionUrl = TMDBImageFunctionUrl | FanartImageFunctionUrl

type TMDBImagePath = `/${ string }.jpg`

export type ListingDateValue = string | Date
export interface ListingWatchLinks {
    amazon?: string
    [ key: string ]: string | undefined
}

export interface TMDBData {
    adult: boolean
    backdrop_path: TMDBImagePath
    genre_ids: number[]
    id: number
    original_language: string
    original_title: string
    overview: string
    poster_path: TMDBImagePath
    release_date: `${ number }-${ number }-${ number }`
    title: string
    video: boolean
    vote_average: number
    slug: string
    tags: string[]
}

export interface ListingFrontMatter extends Partial<TMDBData> {
    title: string
    description?: string
    logo_on_black?: ImageFunctionUrl
    tags?: string[]
    watchLinks?: ListingWatchLinks
    draft?: boolean
    mcuTimelineOrder?: number
}

export interface Listing {
    // Doubles as disable since it's used by Astro
    // https://docs.astro.build/en/guides/markdown-content/#markdown-drafts
    draft?: boolean
    title: string
    name?: string
    sourceListing?: Listing
    overview?: string
    description?: string
    backdrop_path?: TMDBImagePath
    genre_ids?: Array<number>
    id?: number
    date?: unknown
    origin_country?: Array<string>
    original_language: string
    original_title?: string
    popularity?: number
    poster_path?: string
    release_date?: ListingDateValue
    first_air_date?: ListingDateValue
    vote_average?: number
    vote_count?: number
    type?: string
    media_type?: string
    logo_on_black?: string
    slug?: string
    tags?: string[]
    watchLinks?: ListingWatchLinks
    companies?: Array<{
        id: number
        name: string
    }>
    mcuTimelineOrder?: number
    homepageSeasonLabel?: string
    homepageSeasonKey?: string
    // Where a title without a page under /en/ leads
    pageUrl?: string
    // Placed by the Disney+ order instead of the archived spreadsheet
    isDisneyPlusOrdered?: boolean

    // "origin_country": [
    //     "US"
    // ],
    // "original_language": "en",
    // "original_name": "Agatha: House of Harkness",
    // "overview": "Follows Agatha Harkness before her appearance in WandaVision.",
    // "popularity": 2.419,
    // "poster_path": "/akjfAgmQ6KEP5exgJ2DLyyom9Eq.jpg",
    // "vote_average": 0,
    // "vote_count": 0,
    // "title": "Agatha: House of Harkness",
    // "slug": "agatha-house-of-harkness",
    // "type": "tv",
    // "companies": [
    //     {
    //         "name": "Marvel Studios",
    //         "id": "420"
    //     }
    // ]
}

export interface Filter {
    exportName: string
    name: string
    slug: string
    filter: ( listing: Listing ) => boolean
}

// https://amp.dev/documentation/components/websites/amp-img
export interface WebStoryImage {
    props: {
        src: string
        width: number
        height: number
        layout: string
        className?: string
    }
}

export interface WebStoryText {
    text: string
    tagName: string
    props: {
        className?: string
    }
}

export interface WebStoryLink {
    text: string
    tagName: 'a'
    props: {
        href: `https://${ string }`
        className?: string
    }
}
export interface WebStoryLayer {
    props: {
        template: string
        className?: string
    }

    elements: Array<
    WebStoryImage
    | WebStoryText
    | WebStoryLink
    >
}

export interface WebStoryPage {
    id: string
    backgroundSrc: string
    backgroundPoster?: string
    mediaAriaLabel?: string
    layers: Array<WebStoryLayer>
}

export interface WebStoryJsonBookend {
    bookendVersion: string
    shareProviders: Array<string>
    components: Array<{
        type: string
        text?: string
        title?: string
        url?: string
        image?: string
    }>
}
export interface WebStory {
    standalone: string
    title: string
    publisher: string
    publisherLogoSrc: string
    posterPortraitSrc: string
    className: string

    cover: WebStoryPage

    pages: Array<WebStoryPage>

    bookendConfig: WebStoryJsonBookend
}

export interface MCUTimelineSheetRecord {
    TYPE: 'movie' | 'disney-plus' | 'disney-plus-netflix' | 'abc' | 'freeform' | 'hulu' | 'web-series' | 'sony' | 'whih' | 'other' | {}
    TITLE: string
    RELEASE_DATE: string
    NOTES: string
}

export interface MCUTimelineSheet {
    records: Array<MCUTimelineSheetRecord>
}
