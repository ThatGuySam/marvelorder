import fs from 'fs-extra'

import { storePath } from '~/src/config.ts'
import { getDaysBetween } from '~/src/helpers/node/updater/release-date.ts'

export const updateStatePath = `${ storePath }/update-state.json`

const hourMs = 60 * 60 * 1000

// A change has to look the same on two runs this far apart before it is published.
// Slightly under a day so a daily schedule that starts early still counts.
export const confirmHours = 20

// Bigger or riskier changes have to hold still for a week.
export const slowConfirmHours = 7 * 24

// GitHub stops a schedule after 60 days without a commit, which has happened here before.
// Moving this date once a month keeps the daily run alive through quiet months.
const heartbeatDays = 30

interface Candidate {
    value: string
    firstSeen: string
}

interface UpdateStateData {
    checkedAt: string
    failingSince: Record<string, string>
    candidates: Record<string, Candidate>
}

function sortKeys<T> ( record: Record<string, T> ): Record<string, T> {
    return Object.fromEntries( Object.entries( record ).sort( ( [ a ], [ b ] ) => a < b ? -1 : 1 ) )
}

// Rolling memory between runs: which observations are waiting for a second look
// and which sources are failing. Nobody has to read or clear it.
// It only changes when something changes, so quiet days make no commits.
export class UpdateState {
    constructor ( data: Partial<UpdateStateData> = {}, now = new Date() ) {
        this.now = now
        this.checkedAt = data.checkedAt || ''
        this.failingSince = { ...data.failingSince }
        this.candidates = { ...data.candidates }
    }

    now: Date

    checkedAt: string

    failingSince: Record<string, string>

    candidates: Record<string, Candidate>

    private observedKeys = new Set<string>()

    get today () {
        return this.now.toISOString().slice( 0, 10 )
    }

    // Record what a source says now and return how long it has said exactly that, in hours.
    observe ( key: string, value: string ) {
        this.observedKeys.add( key )

        const existing = this.candidates[ key ]

        if ( existing?.value !== value ) {
            this.candidates[ key ] = {
                value,
                firstSeen: this.now.toISOString(),
            }

            return 0
        }

        return ( Number( this.now ) - Date.parse( existing.firstSeen ) ) / hourMs
    }

    // Call once a source was read successfully.
    // Candidates it no longer reports, or that were published, are forgotten.
    settle ( prefix: string, publishedKeys: string[] = [] ) {
        for ( const key of Object.keys( this.candidates ) ) {
            if ( !key.startsWith( prefix ) ) {
                continue
            }

            if ( !this.observedKeys.has( key ) || publishedKeys.includes( key ) ) {
                delete this.candidates[ key ]
            }
        }
    }

    // Titles a source leaves out are kept (ADR-001). This only remembers since when,
    // so each one counts as newly missing once.
    isNewlyMissing ( source: string, key: string ) {
        return !this.candidates[ `missing:${ source }:${ key }` ]
    }

    // Takes every title the source leaves out now, and forgets the ones it lists again.
    // Returns one note that names them all.
    noteMissing ( source: string, titlesByKey: Map<string, string> ) {
        const names: string[] = []

        for ( const [ key, title ] of titlesByKey ) {
            const stateKey = `missing:${ source }:${ key }`

            this.observe( stateKey, title )
            names.push( `${ title } (since ${ this.candidates[ stateKey ].firstSeen.slice( 0, 10 ) })` )
        }

        this.settle( `missing:${ source }:` )

        return names.length > 0 ? `Kept, though the source no longer lists them: ${ names.join( ', ' ) }.` : ''
    }

    waitingCount ( prefix: string ) {
        return Object.keys( this.candidates ).filter( key => key.startsWith( prefix ) ).length
    }

    markFailing ( source: string ) {
        this.failingSince[ source ] ||= this.today

        return this.failingSince[ source ]
    }

    markWorking ( source: string ) {
        delete this.failingSince[ source ]
    }

    toJSON (): UpdateStateData {
        const isDue = !this.checkedAt || getDaysBetween( this.checkedAt, this.today ) >= heartbeatDays

        return {
            checkedAt: isDue ? this.today : this.checkedAt,
            failingSince: sortKeys( this.failingSince ),
            candidates: sortKeys( this.candidates ),
        }
    }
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
