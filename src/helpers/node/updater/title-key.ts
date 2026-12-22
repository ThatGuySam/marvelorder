import { normalizeTitleForTimelineMatch } from '~/src/helpers/node/timeline-matcher.ts'

const romanNumerals = new Map( [
    [ 'ii', '2' ],
    [ 'iii', '3' ],
    [ 'iv', '4' ],
    [ 'vi', '6' ],
    [ 'vii', '7' ],
] )

// One spelling for titles that sources write differently:
// "Untitled X-Men film" and "X-Men", "Black Panther III" and "Black Panther 3".
export function getTitleKey ( title: string ) {
    const slug = normalizeTitleForTimelineMatch( title )
        .replace( /^untitled-/, '' )
        .replace( /-(film|movie)$/, '' )
        .replace( /^the-/, '' )
        .replace( /-volume-/, '-vol-' )

    const parts = slug.split( '-' )
    const lastPart = parts.pop() || ''

    return [ ...parts, romanNumerals.get( lastPart ) || lastPart ].join( '-' )
}

// Titles from pages anyone can edit end up in our README.
// Letters, digits and the punctuation real titles use. No links, no markup.
export function isPlainTitle ( title: string ) {
    return title.length >= 2
        && title.length <= 120
        && /^[\p{L}\p{N}\s.,:;'’"“”!?&*()/–—+#-]+$/u.test( title )
        && !/:\/\/|\bwww\.|\.(?:com|net|org|io)\b/i.test( title )
}
