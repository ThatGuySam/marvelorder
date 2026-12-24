import { readFileSync } from 'node:fs'

import { afterEach, expect, test, vi } from 'vitest'

import {
    getHomepageListings,
    resolveHomepageListings,
} from '~/src/helpers/node/homepage-listings.ts'
import type { Listing } from '~/src/helpers/types.ts'

// A saved copy, so that correcting a date in the live file never breaks this test
vi.mock( '~/src/json/release-corrections.json', async () => ( {
    default: JSON.parse( readFileSync( 'test/fixtures/release-corrections.json', 'utf8' ) ),
} ) )

afterEach( () => {
    vi.useRealTimers()
} )

// The clock is set, so this gives the same answer on any day it runs. It guards deploys and data updates.
// The later days prove that no junk card shows up just because its date went by.
test.each( [
    '2026-12-21',
    '2027-02-13',
    '2030-01-01',
] )( 'Homepage listings collapse transcript duplicates and junk cards on %s', async ( today ) => {
    vi.useFakeTimers( { toFake: [ 'Date' ], now: new Date( `${ today }T12:00:00Z` ) } )

    const listings = await getHomepageListings()

    const expectedSingles = [
        'Agatha All Along',
        'Avengers: Doomsday',
        'Black Panther 3',
        'Deadpool and Korg React',
        'Spider-Man: Brand New Day',
        'The Punisher: One Last Kill',
        'VisionQuest',
        'Wonder Man',
        'Eyes of Wakanda',
        'Madame Web',
        'Venom: The Last Dance',
        'Your Friendly Neighborhood Spider-Man',
    ]

    const expectedAbsent = [
        'LEGO Marvel Avengers: Climate Conundrum',
        'No Way Home: The More Fun Stuff Version',
        'Spider-Man No Way Home: The More Fun Stuff Version',
        'Groot Noses Around',
        'Groot Takes a Bath',
        'Groot\'s First Steps',
        'Magnum Opus',
        'The Little Guy',
        'What If... Peter Quill Attacked Earth\'s Mightiest Heroes?',
        'What If... Iron Man Crashed Into the Grandmaster?',
        'Werewolf By Night in Color',
        'Spider-Man Lotus',
        'Iron Man and His Awesome Friends',
        'Meet Iron Man and His Awesome Friends',
        'Spidey and Iron Man: Avengers Team-Up',
        'Spidey and Iron Man: Avengers Team Up!',
        'Agatha',
        'Agatha: Coven of Chaos',
        'Deadpool\'s Maximum Reactions: Korg and Deadpool',
        'Avengers 5',
        'Avengers: The Kang Dynasty',
        'Fury Files',
        'The Fury Files',
        'Logan Noir',
        'Astonishing X-Men: Torn',
        'Spider-Man 4',
        'Spider-Man 5',
        'Spider-Man 6',
        'Big Hats',
        'MCU Collection',
        'Marvel\'s Avengers: Mightiest Friends',
        'Black Panther 3: Legacy of Wakanda',
        'Thor 5',
        'The Legendary Star-Lord',
        'Doctor Strange: Time Runs Out',
        'El Muerto',
        'The Mutants',
        'LEGO Marvel Avengers: Time Twisted',
        'LEGO Marvel Avengers: Mission Demolition',
        'LEGO Marvel Avengers: Loki in Training',
        'X-Men: Days of Future Past - The Rogue Cut',
        'Marvel Knights: Inhumans',
        'Marvel Super Heroes 4D',
        'Hulk vs. Wolverine',
        'Hulk vs. Thor',
        'Next Avengers: Heroes of Tomorrow',
        'The Incredible Hulk: Edward Norton Cut',
        '8 Arms to Hold You',
        'Spider-Man: Freshman Year',
    ]

    for ( const title of expectedSingles ) {
        expect( listings.filter( ( listing ) => listing.title === title ) ).toHaveLength( 1 )
    }

    for ( const title of expectedAbsent ) {
        expect( listings.filter( ( listing ) => listing.title === title ) ).toHaveLength( 0 )
    }

    const falconListing = listings.find( ( listing ) => listing.title === 'The Falcon and the Winter Soldier' )
    const punisherListings = listings
        .filter( ( listing ) => listing.title === 'Marvel\'s The Punisher' )
        .sort( ( listingA, listingB ) => String( listingA.first_air_date ).localeCompare( String( listingB.first_air_date ) ) )
    const whatIfListings = listings
        .filter( ( listing ) => listing.title === 'What If...?' )
        .sort( ( listingA, listingB ) => String( listingA.first_air_date ).localeCompare( String( listingB.first_air_date ) ) )
    const grootListings = listings
        .filter( ( listing ) => listing.title === 'I Am Groot' )
        .sort( ( listingA, listingB ) => String( listingA.first_air_date ).localeCompare( String( listingB.first_air_date ) ) )
    const doctorStrangeListings = listings
        .filter( ( listing ) => listing.title === 'Doctor Strange' )
        .sort( ( listingA, listingB ) => Number( listingA.id || 0 ) - Number( listingB.id || 0 ) )
    const reactListing = listings.find( ( listing ) => listing.title === 'Deadpool and Korg React' )
    const doomsdayListing = listings.find( ( listing ) => listing.title === 'Avengers: Doomsday' )
    const eyesOfWakandaListing = listings.find( ( listing ) => listing.title === 'Eyes of Wakanda' )
    const beyondSpiderVerseListing = listings.find( ( listing ) => listing.title === 'Spider-Man: Beyond the Spider-Verse' )
    const brandNewDayListing = listings.find( ( listing ) => listing.title === 'Spider-Man: Brand New Day' )
    const wonderManListing = listings.find( ( listing ) => listing.title === 'Wonder Man' )
    const madameWebListing = listings.find( ( listing ) => listing.title === 'Madame Web' )
    const venomLastDanceListing = listings.find( ( listing ) => listing.title === 'Venom: The Last Dance' )
    const friendlyNeighborhoodListing = listings.find( ( listing ) => listing.title === 'Your Friendly Neighborhood Spider-Man' )
    const ghostRiderListing = listings.find( ( listing ) => listing.id === 1738010 )
    const oneLastKillListing = listings.find( ( listing ) => listing.id === 1657196 )
    const visionQuestListing = listings.find( ( listing ) => listing.id === 213375 )
    const blackPanther3Listing = listings.find( ( listing ) => listing.id === 1386618 )
    const daredevilBornAgainListings = listings
        .filter( ( listing ) => listing.title === 'Daredevil: Born Again' )
        .sort( ( listingA, listingB ) => String( listingA.first_air_date ).localeCompare( String( listingB.first_air_date ) ) )
    const xMen97Listings = listings
        .filter( ( listing ) => listing.title === "X-Men '97" )
        .sort( ( listingA, listingB ) => String( listingA.first_air_date ).localeCompare( String( listingB.first_air_date ) ) )
    const agathaListing = listings.find( ( listing ) => listing.title === 'Agatha All Along' )
    const whihListing = listings.find( ( listing ) => listing.title === 'WHIH Newsfront' && listing.id === 69069 )
    const doubleAgentListing = listings.find( ( listing ) => listing.title === 'Marvel\'s Agents of S.H.I.E.L.D.: Double Agent' )
    const starkExpoListing = listings.find( ( listing ) => listing.title === 'Stark Expo Shorts' )
    const hulk1982Listing = listings.find( ( listing ) => listing.title === 'The Incredible Hulk' && listing.id === 11328 )

    expect( falconListing?.id ).toBe( 88396 )
    expect( falconListing?.homepageSeasonLabel || '' ).toBe( '' )
    expect( punisherListings.map( ( listing ) => listing.homepageSeasonLabel ) ).toEqual( [
        'Season 1',
        'Season 2',
    ] )
    expect( punisherListings.map( ( listing ) => listing.first_air_date ) ).toEqual( [
        '2017-11-17',
        '2019-01-18',
    ] )
    expect( punisherListings.every( ( listing ) => !!listing.logo_on_black ) ).toBe( true )
    expect( whatIfListings.map( ( listing ) => listing.homepageSeasonLabel ) ).toEqual( [
        'Season 1',
        'Season 2',
        'Season 3',
    ] )
    expect( grootListings.map( ( listing ) => listing.homepageSeasonLabel ) ).toEqual( [
        'Season 1',
        'Season 2',
    ] )
    expect( doctorStrangeListings.map( ( listing ) => listing.id ) ).toEqual( [
        284052,
    ] )
    expect( reactListing?.logo_on_black ).toBeTruthy()
    expect( doomsdayListing?.logo_on_black ).toBeTruthy()
    expect( eyesOfWakandaListing?.first_air_date ).toBe( '2025-08-01' )
    expect( eyesOfWakandaListing?.logo_on_black ).toBeTruthy()
    expect( beyondSpiderVerseListing?.release_date ).toBe( '2027-06-18' )
    expect( daredevilBornAgainListings.map( listing => listing.homepageSeasonLabel ) ).toEqual( [ 'Season 1', 'Season 2' ] )
    expect( daredevilBornAgainListings.map( listing => listing.first_air_date ) ).toEqual( [ '2025-03-04', '2026-03-24' ] )
    expect( xMen97Listings.map( listing => listing.homepageSeasonLabel ) ).toEqual( [ 'Season 1', 'Season 2' ] )
    expect( xMen97Listings.map( listing => listing.first_air_date ) ).toEqual( [ '2024-03-20', '2026-07-01' ] )
    expect( brandNewDayListing?.release_date ).toBe( '2026-07-31' )
    expect( doomsdayListing?.release_date ).toBe( '2026-12-18' )
    expect( blackPanther3Listing?.release_date ).toBe( '2028-12-15' )
    expect( ghostRiderListing?.title ).toBe( 'Ghost Rider' )
    expect( ghostRiderListing?.release_date ).toBe( '2028' )
    expect( visionQuestListing?.first_air_date ).toBe( '2026-10-13' )
    expect( oneLastKillListing?.logo_on_black ).toBeTruthy()
    expect( ghostRiderListing?.logo_on_black ).toBeTruthy()
    expect( visionQuestListing?.logo_on_black ).toBeTruthy()
    expect( blackPanther3Listing?.logo_on_black ).toBeTruthy()
    expect( brandNewDayListing?.logo_on_black ).toBeTruthy()
    expect( wonderManListing?.logo_on_black ).toBeTruthy()
    expect( madameWebListing?.logo_on_black ).toBeTruthy()
    expect( venomLastDanceListing?.logo_on_black ).toBeTruthy()
    expect( friendlyNeighborhoodListing?.logo_on_black ).toBeTruthy()
    expect( agathaListing?.logo_on_black ).toBeTruthy()
    expect( whihListing?.logo_on_black ).toBeTruthy()
    expect( doubleAgentListing?.logo_on_black ).toBeTruthy()
    expect( starkExpoListing?.logo_on_black ).toBeTruthy()
    expect( hulk1982Listing?.logo_on_black ).toBeTruthy()
} )

test( 'A rumoured title stays off the homepage before and after its date', () => {
    const rumour: Listing = {
        id: 9_000_001,
        title: 'Some Hero: The Next Chapter',
        slug: 'some-hero-the-next-chapter',
        original_language: 'en',
        overview: 'A hero returns.',
        release_date: '2027-02-12',
        tags: [ 'movie', 'company-420' ],
        vote_average: 0,
    }

    const isShown = ( listing: Listing, day: string, knownTitle = '' ) => resolveHomepageListings( [ listing ], {
        now: new Date( `${ day }T12:00:00Z` ),
        snapshotTitleById: new Map( [ [ listing.id, knownTitle ] ] ),
    } ).length > 0

    for ( const day of [ '2027-02-11', '2027-02-13', '2030-01-01' ] ) {
        // No votes, no logo, and TMDB uses another name
        expect( isShown( rumour, day, 'some-hero-3' ) ).toBe( false )
        // TMDB agrees on the name but calls it a rumour
        expect( isShown( { ...rumour, overview: 'Rumored sequel to Some Hero.' }, day, 'some-hero-the-next-chapter' ) ).toBe( false )
        // Any sign that it is real is enough
        expect( isShown( rumour, day, 'some-hero-the-next-chapter' ) ).toBe( true )
        expect( isShown( { ...rumour, logo_on_black: '/logo.svg' }, day, 'some-hero-3' ) ).toBe( true )
    }

    expect( isShown( { ...rumour, vote_average: 7 }, '2027-02-13', 'some-hero-3' ) ).toBe( true )
} )
