// Release dates come as a day, a month, or only a year: 2027-01-13, 2027-03, 2028.
// These helpers never invent the missing part.

// The same release differs by days between countries and between sources
export const sameReleaseDays = 45

export const releaseDatePattern = /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/

export function isReleaseDate ( date: string ) {
    if ( !releaseDatePattern.test( date ) ) {
        return false
    }

    const fullDate = `${ date }-01-01`.slice( 0, 10 )
    const time = Date.parse( fullDate )

    return Number.isFinite( time ) && new Date( time ).toISOString().startsWith( fullDate )
}

export function isExactDate ( date: string ) {
    return date.length === 10 && isReleaseDate( date )
}

// A title leaves Upcoming on its release day.
// Month and year windows stay until that month or year is over.
export function isFutureDate ( date: string, today: string ) {
    if ( !isReleaseDate( date ) ) {
        return false
    }

    return isExactDate( date )
        ? date > today
        : date >= today.slice( 0, date.length )
}

// Windows go after every exact date inside them
export function getDateSortValue ( date: string ) {
    return `${ date }-99-99`.slice( 0, 10 )
}

export function getDaysBetween ( dateA: string, dateB: string ) {
    return Math.abs( Date.parse( dateA ) - Date.parse( dateB ) ) / ( 24 * 60 * 60 * 1000 )
}

export function formatReleaseDate ( date: string ) {
    if ( date.length === 4 ) {
        return date
    }

    return new Date( `${ date }-01`.slice( 0, 10 ) ).toLocaleDateString( 'en-US', {
        timeZone: 'UTC',
        year: 'numeric',
        month: 'long',
        ...( date.length === 10 ? { day: 'numeric' } : {} ),
    } )
}
