import type { UpdateReport } from '~/src/helpers/node/updater/run-update.ts'

const maximumNotes = 12

const statusLabels = {
    updated: 'Updated',
    unchanged: 'No change',
    waiting: 'Change seen, waiting to confirm it',
    refused: 'STALE: kept the last good data',
    skipped: 'Skipped',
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

export function makeUpdateSummary ( report: UpdateReport ) {
    return [
        '## List update',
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
        ...report.lists
            .filter( list => list.keptBecause )
            .map( list => `README list "${ list.name }" was not replaced: ${ clean( list.keptBecause || '' ) }` ),
    ]
}
