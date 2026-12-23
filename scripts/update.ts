// Refreshes every list and data file we can refresh. The same command runs in GitHub Actions
// and on any machine with Bun: bun run update
//
// TMDB_API_KEY is optional. Without it titles, posters and descriptions stay as they are.
// preview/updater/check.mjs passes the address of a rehearsal website's releases.json.

import { spawnSync } from 'node:child_process'

import fs from 'fs-extra'

import { runUpdate } from '~/src/helpers/node/updater/run-update.ts'
import {
    makeUpdateSummary,
    makeWarnings,
} from '~/src/helpers/node/updater/summary.ts'

const reportPath = './.artifacts/update-report.json'

const { TMDB_API_KEY = '', ...environment } = process.env

function checkSite () {
    console.log( 'Testing the site with the new TMDB data' )

    // The tests never see the key
    const { status } = spawnSync( process.execPath, [ 'run', 'build-test' ], {
        env: environment,
        stdio: 'inherit',
    } )

    return status === 0
}

const [ feedUrl ] = process.argv.slice( 2 )

const report = await runUpdate( {
    feedUrl,
    tmdbApiKey: TMDB_API_KEY.trim(),
    checkSite,
} )

const summary = makeUpdateSummary( report )

console.log( summary )

await fs.outputJson( reportPath, report, { spaces: 4 } )

if ( process.env.GITHUB_STEP_SUMMARY ) {
    await fs.appendFile( process.env.GITHUB_STEP_SUMMARY, summary )
}

if ( process.env.GITHUB_ACTIONS ) {
    for ( const warning of makeWarnings( report ) ) {
        console.log( `::warning title=List update::${ warning }` )
    }
}
