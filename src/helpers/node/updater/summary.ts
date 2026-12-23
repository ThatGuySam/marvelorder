import type { UpdateReport } from '~/src/helpers/node/updater/run-update.ts'

const maximumNotes = 12

const statusLabels = {
    updated: 'Updated',
    unchanged: 'No change',
    waiting: 'Change seen, waiting to confirm it',
    refused: 'STALE: kept the last good data',
    skipped: 'Skipped',
    unused: 'Not used',
}

// Source text is untrusted. One line, no HTML, and nothing GitHub would read as a command.
function clean ( text: string ) {
    return text
        .replace( /\s+/g, ' ' )
        .replaceAll( '::', ': :' )
        .replace( /[<>|`]/g, '' )
        .trim()
}

function makeNoteLines ( notes: string[] ) {
    const lines = notes.slice( 0, maximumNotes ).map( note => `  - ${ clean( note ) }` )

    if ( notes.length > maximumNotes ) {
        lines.push( `  - And ${ notes.length - maximumNotes } more in the report file.` )
    }

    return lines
}

function describeAge ( checkedAt: string, now: string ) {
    const hours = Math.floor( ( Date.parse( now ) - Date.parse( checkedAt ) ) / ( 60 * 60 * 1000 ) )

    if ( hours < 1 ) {
        return 'less than an hour ago'
    }

    return hours < 48
        ? `${ hours } ${ hours === 1 ? 'hour' : 'hours' } ago`
        : `${ Math.floor( hours / 24 ) } days ago`
}

function describeReleaseData ( { ranAt, releaseData: { from, checkedAt } }: UpdateReport ) {
    if ( from === 'this repository' ) {
        return checkedAt
            ? `Release data: what this repository already had, accepted on ${ checkedAt }. No source could be used.`
            : 'Release data: none. No source could be used.'
    }

    const place = from === 'Wikipedia' ? 'read from Wikipedia directly' : `from ${ from }`

    return `Release data: ${ place }, last checked ${ describeAge( checkedAt, ranAt ) } (${ checkedAt.slice( 0, 16 ).replace( 'T', ' ' ) } UTC).`
}

export function makeUpdateSummary ( report: UpdateReport ) {
    return [
        '## List update',
        '',
        describeReleaseData( report ),
        '',
        '### Sources',
        '',
        ...report.sources.flatMap( ( { name, status, notes, dataFrom, failingSince } ) => [
            `- **${ name }**: ${ statusLabels[ status ] }.${ dataFrom ? ` Data from ${ dataFrom }.` : '' }${ failingSince ? ` Failing since ${ failingSince }.` : '' }`,
            ...makeNoteLines( notes ),
        ] ),
        '',
        '### README lists',
        '',
        ...report.lists.flatMap( ( { name, titles, notes, keptBecause } ) => [
            keptBecause
                ? `- **${ name }**: STALE: kept the current list, because ${ clean( keptBecause ) }.`
                : `- **${ name }**: ${ titles } entries.`,
            ...makeNoteLines( notes ),
        ] ),
        '',
        '### Changed files',
        '',
        ...( report.changedFiles.length > 0
            ? [
                ...report.changedFiles.slice( 0, maximumNotes ).map( path => `- ${ path.replace( /^\.\//, '' ) }` ),
                ...( report.changedFiles.length > maximumNotes ? [ `- And ${ report.changedFiles.length - maximumNotes } more.` ] : [] ),
            ]
            : [ 'None.' ] ),
        '',
    ].join( '\n' )
}

// Shown on the run page in GitHub Actions
export function makeWarnings ( report: UpdateReport ) {
    return [
        ...report.sources
            .filter( source => source.status === 'refused' )
            .map( source => `${ source.name } is stale since ${ source.failingSince }. ${ clean( source.notes.join( ' ' ) ) }` ),
        ...report.sources
            .filter( source => source.status === 'unused' && source.failingSince )
            .map( source => `${ source.name } cannot be used since ${ source.failingSince }. ${ clean( source.notes.join( ' ' ) ) }` ),
        ...report.lists
            .filter( list => list.keptBecause )
            .map( list => `README list "${ list.name }" was not replaced: ${ clean( list.keptBecause || '' ) }` ),
    ]
}
