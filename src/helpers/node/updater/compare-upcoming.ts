// Does the README's Upcoming list say what the website says? Used by `bun run check:live`.

import { getReleaseLabel } from '~/src/helpers/node/updater/mcu-releases.ts'
import { noDateLabel } from '~/src/helpers/node/updater/readme-lists.ts'
import { formatReleaseDate } from '~/src/helpers/node/updater/release-date.ts'
import {
    getCatalogUpcoming,
    type CatalogRow,
} from '~/src/helpers/node/updater/timeline-catalog.ts'

// Names and dates as people read them
export interface UpcomingTitle {
    title: string
    date: string
}

export function readUpcomingList ( readme: string ): UpcomingTitle[] {
    const block = readme.split( '<!-- start-upcoming-list -->' )[ 1 ]?.split( '<!-- end-upcoming-list -->' )[ 0 ]

    if ( block === undefined ) {
        throw new Error( 'The README has no Upcoming list' )
    }

    // - July 28, 2028 - [Ghost Rider](https://...) - [Edit](https://...)
    return block.split( '\n' ).filter( line => line.startsWith( '- ' ) ).map( ( line ) => {
        const [ , date, linked, plain ] = line.match( /^- (.+?) - (?:\[((?:\\.|[^\\\]])+)\]\(.*|(.+))$/ ) || []

        if ( !date ) {
            throw new Error( `The Upcoming list has a line that cannot be read: ${ line }` )
        }

        return { title: ( linked || plain ).replace( /\\(.)/g, '$1' ), date }
    } )
}

export function readCatalog ( rows: CatalogRow[], today: string ): UpcomingTitle[] {
    return getCatalogUpcoming( rows, today ).map( row => ( {
        title: getReleaseLabel( row ),
        date: row.date ? formatReleaseDate( row.date ) : noDateLabel,
    } ) )
}

export function compareUpcoming ( readme: UpcomingTitle[], website: UpcomingTitle[] ) {
    const titles = Array.from( new Set( [ ...readme, ...website ].map( ( { title } ) => title ) ) )
    const getDates = ( list: UpcomingTitle[], title: string ) => list.filter( entry => entry.title === title ).map( ( { date } ) => date ).join( ' and ' )

    return titles.flatMap( ( title ) => {
        const [ inReadme, onWebsite ] = [ getDates( readme, title ), getDates( website, title ) ]

        if ( inReadme === onWebsite ) {
            return []
        }

        if ( !inReadme || !onWebsite ) {
            return [ `${ title } (${ inReadme || onWebsite }) is only ${ inReadme ? 'in the README' : 'on the website' }` ]
        }

        return [ `${ title } is "${ inReadme }" in the README and "${ onWebsite }" on the website` ]
    } )
}
