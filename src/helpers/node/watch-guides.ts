// The watch guides live on the timeline (preview/guides). Each one names the titles it covers,
// so the page of a title can link to its guides without a second list to keep up to date.

import { guides } from '~/preview/site/guides.js'

interface GuideFile {
    title: string
    sections: Array<{ films?: Array<{ slug: string }> }>
}

export interface WatchGuide {
    title: string
    url: string
    // The names of the title pages it covers, like x2-36658
    pages: Set<string>
}

const files = import.meta.glob<GuideFile>( '/preview/guides/*.json', { eager: true, import: 'default' } )

export const watchGuides: WatchGuide[] = guides.map( ( { id, path }: { id: string, path: string } ) => {
    const { title, sections } = files[ `/preview/guides/${ id }.json` ]
    const slugs = sections.flatMap( section => section.films ?? [] ).map( film => film.slug )

    return {
        title,
        // Where preview/mount/build.mjs puts them on marvelorder.com
        url: `/timeline${ path }`,
        // A guide can name one season, but all seasons share a page here
        pages: new Set( slugs.map( slug => slug.replace( /-season-\d+$/, '' ) ) ),
    }
} )

export function getWatchGuides ( pathname: string ) {
    const [ , page = '' ] = pathname.match( /^\/en\/([^/]+)\/?$/ ) || []

    return watchGuides.filter( guide => guide.pages.has( page ) )
}
