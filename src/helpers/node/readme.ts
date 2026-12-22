export function updateMarkdownContent ( options: any = {} ) {
    const {
        sourceMarkdown,
        newMarkdown,
        markerString,
    } = options

    const startMarker = `<!-- start-${ markerString } -->`
    const endMarker = `<!-- end-${ markerString } -->`

    // Throw if start or end marker is not found
    if ( !sourceMarkdown.includes( startMarker ) || !sourceMarkdown.includes( endMarker ) ) {
        throw new Error( `Missing start or end marker for ${ markerString }` )
    }

    const startIndex = sourceMarkdown.indexOf( startMarker ) + startMarker.length
    const endIndex = sourceMarkdown.indexOf( endMarker )

    const newReadmeListContent = [
        sourceMarkdown.slice( 0, startIndex ),
        newMarkdown,
        sourceMarkdown.slice( endIndex ),
    ].join( '' )

    return newReadmeListContent
}

function countLinks ( markdown: string ) {
    return markdown.split( '](https://marvelorder.com/en/' ).length - 1
}

function getListContent ( markdown: string, markerString: string ) {
    return markdown.split( `<!-- start-${ markerString } -->` )[ 1 ]?.split( `<!-- end-${ markerString } -->` )[ 0 ] || ''
}

// Swap in a new list, unless it is empty or lost too many of the links the old one had.
// Returns the reason when it keeps the old one.
export function replaceReadmeList ( { readme, markerString, list, minimumShare = 0 }: {
    readme: string
    markerString: string
    list: string
    // How much of the old list has to survive, from 0 to 1
    minimumShare?: number
} ) {
    const updated = updateMarkdownContent( {
        sourceMarkdown: readme,
        newMarkdown: `\n\n${ list }\n\n`,
        markerString,
    } )

    const previousCount = countLinks( getListContent( readme, markerString ) )
    const nextCount = countLinks( list )

    if ( nextCount === 0 || nextCount < previousCount * minimumShare ) {
        return {
            readme,
            refusal: `the new list has ${ nextCount } titles and the current one has ${ previousCount }`,
        }
    }

    return { readme: updated, refusal: '' }
}
