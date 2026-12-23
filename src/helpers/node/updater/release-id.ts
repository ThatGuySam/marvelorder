// One stable name for a release, the same in the corrections file, the README and the website:
//
//   movie/1738010              a film, by its TMDB number
//   tv/138503                  a show, which also stands for its first season
//   tv/138503/season-2         a later season
//   tv/138505/the-winter-soldier   a season that has a name instead of a number
//   title/zodiac               a title without a TMDB number, by its own name
//
// Imports nothing, so the timeline Worker and its checks can load it as it is.

export function makeIdSlug ( text: string ) {
    return text
        .normalize( 'NFKD' )
        .toLowerCase()
        .replace( /['’\u0300-\u036F]/g, '' )
        .replace( /[^a-z0-9]+/g, '-' )
        .replace( /^-|-$/g, '' )
}

// Seasons are "2", or a name for the ones that have one
function getSeasonSlug ( season = '' ) {
    if ( season === '' || season === '1' ) {
        return ''
    }

    return /^\d+$/.test( season ) ? `season-${ season }` : makeIdSlug( season )
}

export function makeReleaseId ( titleId: string, season?: string ) {
    return [ titleId, getSeasonSlug( season ) ].filter( Boolean ).join( '/' )
}

// "tv/138503/season-2" belongs to "tv/138503"
export function getTitleId ( releaseId: string ) {
    return releaseId.split( '/' ).slice( 0, 2 ).join( '/' )
}
