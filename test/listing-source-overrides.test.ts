import { readFileSync } from 'node:fs'

import { expect, test, vi } from 'vitest'

import {
    getAuthoritativeReleaseDateOverride,
    normalizeListingObservation,
} from '~/src/helpers/node/listing-source-overrides.ts'

// A saved copy, so that correcting a date in the live file never breaks this test
vi.mock( '~/src/json/release-corrections.json', async () => ( {
    default: JSON.parse( readFileSync( 'test/fixtures/release-corrections.json', 'utf8' ) ),
} ) )

test( 'Listing observation normalization restores blank TMDB dates when frontmatter clears them', () => {
    const normalizedListing = normalizeListingObservation(
        {
            id: 241388,
            title: 'Eyes of Wakanda',
            first_air_date: '',
        } as any,
        {
            first_air_date: '2025-08-01',
        } as any,
    )

    expect( normalizedListing.first_air_date ).toBe( '2025-08-01' )
} )

test( 'Authoritative release date overrides replace stale or missing studio dates', () => {
    const spiderManOverride = getAuthoritativeReleaseDateOverride( {
        id: 969681,
    } )
    const beyondSpiderVerse = normalizeListingObservation(
        {
            id: 911916,
            title: 'Spider-Man: Beyond the Spider-Verse',
            release_date: '',
        } as any,
        {},
    )
    const brandNewDay = normalizeListingObservation(
        {
            id: 969681,
            title: 'Spider-Man: Brand New Day',
            release_date: '2026-07-29',
        } as any,
        {},
    )

    expect( spiderManOverride?.date ).toBe( '2026-07-31' )
    expect( beyondSpiderVerse.release_date ).toBe( '2027-06-18' )
    expect( brandNewDay.release_date ).toBe( '2026-07-31' )
} )

test( 'Title-scoped studio dates resolve duplicate TMDB observations', () => {
    const doomsday = normalizeListingObservation(
        {
            id: 1003596,
            title: 'Avengers: Doomsday',
            release_date: '2026-12-16',
        } as any,
        {},
    )
    const oldPlaceholder = normalizeListingObservation(
        {
            id: 1003596,
            title: 'Avengers 5',
            release_date: '2026-04-29',
        } as any,
        {},
    )
    const visionQuest = normalizeListingObservation(
        {
            id: 213375,
            title: 'VisionQuest',
            first_air_date: '',
        } as any,
        {},
    )

    expect( doomsday.release_date ).toBe( '2026-12-18' )
    expect( oldPlaceholder.release_date ).toBe( '2026-04-29' )
    expect( visionQuest.first_air_date ).toBe( '2026-10-13' )
} )
