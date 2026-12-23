// Compares the README's Upcoming list with the live website and prints every difference.
// Reads four public pages, needs no key and changes nothing.
//
//   bun run check:live              the README on GitHub
//   bun run check:live README.md    the one in this folder
//
// Exits with 1 when they differ and with 2 when it could not compare them.

import { appendFile, readFile } from 'node:fs/promises'

import {
    compareUpcoming,
    readCatalog,
    readUpcomingList,
} from '~/src/helpers/node/updater/compare-upcoming.ts'
import type { ReleaseFeed } from '~/src/helpers/node/updater/release-record.ts'
import { getCatalogUpcoming } from '~/src/helpers/node/updater/timeline-catalog.ts'

const [
    readme = 'https://raw.githubusercontent.com/ThatGuySam/marvelorder/main/README.md',
    site = 'https://marvelorder.com',
] = process.argv.slice( 2 )

async function get ( url: string ) {
    const response = await fetch( url, { signal: AbortSignal.timeout( 30_000 ) } )

    if ( !response.ok ) {
        throw new Error( `${ url } answered HTTP ${ response.status }` )
    }

    return response
}

// The comparison works without it. It only says how fresh the website is.
async function describeFeed () {
    try {
        const { checkedAt, changedAt, sources }: ReleaseFeed = await ( await get( `${ site }/timeline/releases.json` ) ).json()
        const failing = sources.filter( source => source.failingSince ).map( source => `"${ source.name }" since ${ source.failingSince }` )

        return [
            `The website last checked its sources at ${ checkedAt }, and its releases last changed at ${ changedAt }.`,
            ...( failing.length > 0 ? [ `It cannot read ${ failing.join( ', ' ) }.` ] : [] ),
        ]
    }
    catch ( error ) {
        return [ `The website shows the titles from its last build, because there is no newer data: ${ ( error as Error ).message }.` ]
    }
}

// The homepage is made from the catalog, so a title that is missing there points at a page gone stale
async function findMissingOnHomepage ( titles: string[] ) {
    const html = await ( await get( `${ site }/` ) ).text()

    return titles.filter( title => !html.includes( `>${ title.replaceAll( '&', '&amp;' ) }` ) )
}

async function check () {
    const today = new Date().toISOString().slice( 0, 10 )
    const inReadme = readUpcomingList( readme.startsWith( 'https://' ) ? await ( await get( readme ) ).text() : await readFile( readme, 'utf8' ) )
    const rows = await ( await get( `${ site }/timeline/data.json` ) ).json()

    if ( !Array.isArray( rows ) || rows.length < 100 ) {
        throw new Error( 'the website sent no catalog' )
    }

    const onWebsite = readCatalog( rows, today )
    const missing = await findMissingOnHomepage( Array.from( new Set( getCatalogUpcoming( rows, today ).map( row => row.title ) ) ) )
    const differences = [
        ...compareUpcoming( inReadme, onWebsite ),
        ...missing.map( title => `${ title } is in the website's catalog and not on its homepage` ),
    ]

    return {
        differences,
        lines: [
            differences.length > 0
                ? `The README and the website disagree. Differences: ${ differences.length }.`
                : `The README and the website agree on all ${ onWebsite.length } upcoming titles.`,
            ...( differences.length > 0 ? [ '', ...differences.map( difference => `- ${ difference }` ), '' ] : [] ),
            ...await describeFeed(),
            ...( differences.length > 0 ? [ 'GitHub Actions brings the README up to date four times a day.' ] : [] ),
        ],
    }
}

const { differences, lines } = await check().catch( error => ( {
    differences: null,
    lines: [ `Could not compare the README with the website: ${ ( error as Error ).message }.` ],
} ) )

console.log( lines.join( '\n' ) )

if ( process.env.GITHUB_STEP_SUMMARY ) {
    await appendFile( process.env.GITHUB_STEP_SUMMARY, `### README and website\n\n${ lines.join( '\n' ) }\n` )
}

if ( process.env.GITHUB_ACTIONS && differences?.length !== 0 ) {
    console.log( `::warning title=README and website::${ lines[ 0 ] }` )
}

process.exitCode = differences === null ? 2 : Math.min( differences.length, 1 )
