<template>
    <div class="flex flex-col items-start gap-8">
        <div class="relative aspect-video w-full flex items-center px-12">
            <ListingLogo
                :src="mappedListing"
                :base-size="540"
                class="h-auto w-full relative transition-all"
            />
        </div>

        <h1
            id="overview"
            class="content-title text-3xl md:text-5xl font-black"
        >
            {{ mappedListing.title }}
        </h1>

        <div
            v-if="upcomingDates.length > 0"
            class="flex w-full flex-col gap-4"
        >
            <div
                v-for="{ label, date } in upcomingDates"
                :key="label"
            >
                <div class="text-xs">
                    {{ label }}
                </div>
                <div class="text-2xl font-bold">
                    {{ date }}
                </div>
            </div>
        </div>

        <div
            v-else-if="daysUntilRelease !== null"
            class="w-full"
        >
            <div class="text-xs">
                Releases in
            </div>
            <div class="text-2xl font-bold">
                {{ daysUntilRelease }} Days
            </div>
        </div>

        <ButtonLink
            v-if="isValidHttpUrl(mappedListing?.watchLinks?.amazon) && context !== 'listing-page'"
            :href="mappedListing.watchLinks.amazon"
            target="_blank"
            class="amazon-link text-black text-sm font-bold bg-amber-400"
        >
            <div class="flex">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd" />
                </svg>
                <div>
                    Watch on Prime Video
                </div>
            </div>
        </ButtonLink>

        <h2 id="description" class="font-bold">
            Description
        </h2>
        <div class="content-description">
            {{ mappedListing.overview }}
        </div>

        <div class="credits opacity-50">
            <div>Title data via <a class="underline" href="https://www.themoviedb.org/">The Movie Database</a></div>
            <div
                v-if="hasFanartLogo(mappedListing)"
            >
                Image via <a class="underline" href="https://fanart.tv/">Fanart.tv</a>
            </div>

            <div
                v-if="isMcuSheetOrdered(mappedListing)"
            >
                Timeline Order data via <a class="underline" href="https://docs.google.com/spreadsheets/d/1Xfe--9Wshbb3ru0JplA2PnEwN7mVawazKmhWJjr_wKs/edit#gid=0">r/MarvelStudios MCU Viewing</a>
            </div>

            <div
                v-if="mappedListing.isDisneyPlusOrdered"
            >
                Disney+ order via <a class="underline" href="https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe_timeline">Wikipedia</a> (<a class="underline" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA</a>)
            </div>
        </div>

        <span class="relative z-0 inline-flex text-center md:flex-row flex-col shadow-sm md:divide-x md:divide-y-0 divide-y divide-gray-700 border border-gray-300 rounded-md bg-black/50 md:py-3 md:px-0 px-4">
            <template
                v-for="(link, i) in links"
                :key="i"
            >
                <a
                    v-if="link.enabled"
                    type="button"
                    :href="link.href"
                    class="relative inline-flex justify-center items-center font-medium focus:z-10 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 text-white"
                >
                    <div
                        class="inner-link hover:bg-indigo-400 active:bg-indigo-600 rounded-md px-4 md:py-2 md:mx-0 md:-my-3 py-3 -mx-4" :class="[
                            i !== 0 ? 'md:-ml-px' : '',
                            // Last Link
                            // i === totalLinks - 1 ? 'rounded-r-md' : ''
                        ]"
                    >
                        {{ link.label }}
                    </div>
                </a>
            </template>
        </span>
    </div>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import { DateTime, Interval } from 'luxon'

import ListingLogo from './listing-logo.vue'
import ButtonLink from './button-link.vue'
import { isValidHttpUrl } from '~/src/helpers/check'
import { ensureMappedListing, type MappedListing } from '~/src/helpers/node/listing'
import {
    hasFanartLogo,
    isMcuSheetOrdered,
    isUpcoming,
} from '~/src/helpers/listing-filters'
import type { Listing } from '~/src/helpers/types'

const now = DateTime.now()

type ListingLike = Listing | MappedListing

interface UpcomingDate {
    label: string
    date: string
}

interface ListingLink {
    enabled: boolean
    label: string
    href: string
}

export default defineComponent( {
    components: {
        ListingLogo,
        ButtonLink,
    },
    props: {
        listing: {
            type: Object as PropType<ListingLike>,
            required: true,
        },
        context: {
            type: String,
            default: 'listing-column',
        },
        // Set on a title page, which is built once and stays the same for weeks.
        // Lists run in the browser and count the days themselves.
        upcomingDates: {
            type: Array as PropType<UpcomingDate[]>,
            default: () => [],
        },
    },
    computed: {
        mappedListing (): MappedListing {
            return ensureMappedListing( this.listing )
        },
        daysUntilRelease (): number | null {
            // Only a day can be counted down to, not a month or a year
            if ( this.context === 'listing-page' || !this.mappedListing.hasSpecificDate || !isUpcoming( this.mappedListing ) ) {
                return null
            }

            const untilRelease = Interval.fromDateTimes( now, this.mappedListing.date )

            return Math.round( untilRelease.length( 'days' ) )
        },
        links (): ListingLink[] {
            return [
                {
                    enabled: this.context !== 'listing-page',
                    label: 'Full details',
                    href: this.mappedListing.endpoint,
                },
                {
                    enabled: true,
                    label: 'Edit on GitHub',
                    href: this.mappedListing.githubEditUrl,
                },
            ]
        },
    },
    methods: {
        isValidHttpUrl,

        // Filters
        hasFanartLogo,
        isMcuSheetOrdered,
    },
} )
</script>
