import { build } from 'esbuild'
import { expect, test } from 'vitest'

// The Cloudflare Worker and `bun run update` share these modules. A Worker has no files.

async function getImports ( ...names: string[] ) {
    const { metafile } = await build( {
        entryPoints: names.map( name => `src/helpers/node/updater/${ name }.ts` ),
        outdir: 'unused',
        bundle: true,
        write: false,
        metafile: true,
        format: 'esm',
        platform: 'node',
        // Optional in linkedom, which has a stand-in for it
        external: [ 'canvas' ],
        logLevel: 'silent',
    } )

    return {
        files: Object.keys( metafile.inputs ),
        builtins: Object.values( metafile.inputs )
            .flatMap( input => input.imports )
            .filter( imported => imported.external )
            .map( imported => imported.path.replace( /^node:/, '' ) ),
    }
}

test( 'Collecting, accepting and resolving releases needs no files', async () => {
    const { files, builtins } = await getImports( 'collect-source', 'resolve-releases', 'timeline-catalog' )

    expect( files.filter( file => /fs-extra|graceful-fs|fast-glob/.test( file ) ) ).toEqual( [] )
    expect( Array.from( new Set( builtins ) ).sort() ).toEqual( [ 'canvas', 'crypto', 'perf_hooks' ] )
} )

test( 'The timeline takes in nothing but its own few modules', async () => {
    const { files } = await getImports( 'release-record', 'timeline-catalog' )

    expect( files.sort() ).toEqual( [ 'release-date', 'release-id', 'release-record', 'timeline-catalog' ].map( name => `src/helpers/node/updater/${ name }.ts` ) )
} )
