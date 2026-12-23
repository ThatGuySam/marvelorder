// The updater's checked-in files. Every other module here works on plain data,
// so the same rules also run in a Cloudflare Worker, which has no files.

import fs from 'fs-extra'

import { storePath } from '~/src/config.ts'
import type { DisneyOrder } from '~/src/helpers/node/updater/disney-order.ts'
import type { McuReleases } from '~/src/helpers/node/updater/mcu-releases.ts'
import { UpdateState } from '~/src/helpers/node/updater/state.ts'
import type { StoredRelease } from '~/src/helpers/node/updater/stored-releases.ts'

export const disneyOrderPath = `${ storePath }/disney-plus-order.json`

export const mcuReleasesPath = `${ storePath }/mcu-releases.json`

export const releasesPath = `${ storePath }/releases.json`

export const updateStatePath = `${ storePath }/update-state.json`

export async function readDisneyOrder (): Promise<DisneyOrder | null> {
    return await fs.pathExists( disneyOrderPath ) ? fs.readJson( disneyOrderPath ) : null
}

export async function readMcuReleases (): Promise<McuReleases | null> {
    return await fs.pathExists( mcuReleasesPath ) ? fs.readJson( mcuReleasesPath ) : null
}

export async function readReleases (): Promise<StoredRelease[]> {
    return await fs.pathExists( releasesPath ) ? ( await fs.readJson( releasesPath ) ).releases : []
}

export async function readUpdateState ( now = new Date() ) {
    const data = await fs.pathExists( updateStatePath )
        ? await fs.readJson( updateStatePath )
        : {}

    return new UpdateState( data, now )
}

// Leaves the file alone when nothing changed, so its date and Git stay quiet.
export async function writeFileIfChanged ( path: string, content: string ) {
    const existing = await fs.pathExists( path ) ? await fs.readFile( path, 'utf8' ) : null

    if ( existing === content ) {
        return false
    }

    await fs.outputFile( path, content )

    return true
}

export async function writeJsonIfChanged ( path: string, data: unknown ) {
    return writeFileIfChanged( path, `${ JSON.stringify( data, null, 4 ) }\n` )
}
