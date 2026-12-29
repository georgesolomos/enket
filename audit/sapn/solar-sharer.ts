// Private scope of the evidence reviewed in solar-sharer.md. Classification is
// specific to each captured revision. The regional rule lives in src/home.
import type { SolarSharerTerms } from '../../src/home/solar-sharer.ts'
import type { DiscoveryCapture } from '../discovery/population.ts'
import { reviewedRevision, type Revision } from './revision.ts'

export type SolarSharerReview = SolarSharerTerms &
  Revision & {
    excessBand?: 'Solar Soak'
    eligibilitySha256?: string
  }

const agl = { endpoint: 'agl', distributor: 'SA Power Networks', retailerDailyKWh: 24 } as const
const redEnergy = {
  endpoint: 'red-energy',
  distributor: 'SA Power Networks',
  retailerDailyKWh: 24,
  retailerBatteryCharging: 'included-in-primary-load',
} as const
const tango = {
  endpoint: 'tango',
  distributor: 'SA Power Networks',
  retailerDailyKWh: 24,
  // Identical OTHER arrays. The full responses have independent clock reviews.
  eligibilitySha256: '1166f60191fd4fbb76325ba296979e43f024c671008a1dd125cf5ae8358ca991',
} as const
export const solarSharerReviews: readonly SolarSharerReview[] = [
  {
    endpoint: 'flow-power',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
    retailerBatteryCharging: 'included-in-primary-load',
    planId: 'FP11199353SRE1@EME',
    lastUpdated: '2026-09-30T14:05:36.076Z',
    sha256: '9aca4b7081b0d1daab028a22bba8e2815474742099b469fe4c859c60c90c9e7c',
  },
  {
    ...tango,
    planId: 'TAN1128312SRE2@EME',
    lastUpdated: '2026-09-30T14:06:49.659Z',
    sha256: '0c0a94e41683f11212badf3c6eb6d9640560fe168ec06f0df9ff167f0006ad60',
  },
  {
    ...tango,
    planId: 'TAN1128313SRE2@EME',
    lastUpdated: '2026-09-30T14:06:48.548Z',
    sha256: 'f737cf480cfea6f74315eacae4475eb87ee6137b095422cf8ffd6f17bf081001',
  },
  {
    endpoint: 'sumo-power',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
    planId: 'SUM1125533SRE3@EME',
    lastUpdated: '2026-11-18T06:07:50.206Z',
    sha256: '8bf8ddb9766e86e41a3fe2ec394477668c4bdca91a011b0c9055bab3e3be45d1',
  },
  {
    endpoint: 'sumo-power',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
    planId: 'SUM1125536SRE4@EME',
    lastUpdated: '2026-11-18T06:07:50.540Z',
    sha256: '17ea32239117f5c185248f3a9a68abcb2c6fc6ae4d8866b6cdfeba6cf44b906d',
  },
  {
    ...redEnergy,
    planId: 'RED1116698SRE3@EME',
    lastUpdated: '2026-12-14T14:05:46.845Z',
    sha256: 'ee0ea0555da75103efc4f6e82a42332d24b4494fa6eecba89942878f90090ac7',
  },
  {
    ...redEnergy,
    planId: 'RED1116701SRE3@EME',
    lastUpdated: '2026-12-14T14:05:46.874Z',
    sha256: 'b5921d2753ec57ae176ef88ddec8204b8f29c9c42344b8a8c71bf6d85be305bb',
  },
  {
    ...redEnergy,
    planId: 'RED1116700SRE3@EME',
    lastUpdated: '2026-12-14T14:05:46.864Z',
    sha256: '9b5304540e92fbb3179dd5ae401703d4d094ef0de3c27107af1611ffc89f7b9d',
  },
  {
    ...redEnergy,
    planId: 'RED1116699SRE3@EME',
    lastUpdated: '2026-12-14T14:05:46.819Z',
    sha256: '4e907f02c41841c13848c0b41fdab7ff3a554b450429b0282ca96379b5cf4697',
  },
  {
    endpoint: 'energyaustralia',
    distributor: 'SA Power Networks',
    retailerDailyKWh: null,
    billingPeriodAverageKWhPerDay: 24,
    planId: 'ENE1147744SRE3@EME',
    lastUpdated: '2026-09-30T14:07:41.315Z',
    sha256: '8d804a90c555e23f6f27d964bcfedeed0d3d27356240235ee13da297f6f54072',
  },
  {
    endpoint: 'energyaustralia',
    distributor: 'SA Power Networks',
    retailerDailyKWh: null,
    billingPeriodAverageKWhPerDay: 24,
    planId: 'ENE1147745SRE3@EME',
    lastUpdated: '2026-09-30T14:07:40.874Z',
    sha256: '9bef659666b754b79c14881b63b4f00be149720f367e69a5bdc0c11b34612285',
  },
  {
    endpoint: 'diamond',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
    planId: 'DIA1122061SRE2@EME',
    lastUpdated: '2026-08-07T03:51:07.057Z',
    sha256: '6a819631002bfd28cfa07a55216b769d34d92e9f270d20562ae63352b642cccd',
  },
  {
    endpoint: 'diamond',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
    planId: 'DIA1122062SRE2@EME',
    lastUpdated: '2026-08-07T03:51:07.082Z',
    sha256: '64a4b5d80993a882d431bf4cfd12afa35aa238f9faad955bd52c788a91f18f77',
  },
  {
    endpoint: 'covau',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
    planId: 'COV1117999SRE1@EME',
    lastUpdated: '2026-06-30T14:06:51.067Z',
    sha256: 'b7ab76c03edd35a02d36b3d3be8938d9d345be25baba4352c246f16de24db988',
  },
  {
    endpoint: 'covau',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
    planId: 'COV1165753SRE1@EME',
    lastUpdated: '2026-09-08T14:05:21.644Z',
    sha256: '842abfc75559f3754eacd160854d7be492e7f679608631e4f5ce1769bc6291b9',
  },
  {
    ...agl,
    planId: 'AGL1123054SRE3@EME',
    lastUpdated: '2026-12-09T04:45:15.807Z',
    sha256: '2d2b2f06d2a49512ce3343f51be6dc36e5ccb2bb9eb93592c91986cb641d6828',
  },
  {
    ...agl,
    planId: 'AGL1175154SRE3@EME',
    lastUpdated: '2026-12-09T04:45:24.748Z',
    sha256: 'a3db22343a6dbb385552bcfa28dc97beb5e40da96d3cf4522194c009ef5e227a',
  },
  {
    ...agl,
    planId: 'AGL1175153SRE3@EME',
    lastUpdated: '2026-12-09T04:45:16.492Z',
    sha256: '5bcf03afd3b0b88df55e3e719c7e0d32f489b8501923a58fa8fbd5370968ee6c',
  },
  {
    endpoint: 'ovo-energy',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
    planId: 'OVO1110158SRE3@EME',
    lastUpdated: '2026-06-30T23:13:30.989Z',
    sha256: '31fca4f15a80707fbd8951f2e5289175eae925cb935efd55e17f418108779941',
  },
  {
    endpoint: 'ovo-energy',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
    planId: 'OVO1110157SRE3@EME',
    lastUpdated: '2026-06-30T23:13:30.896Z',
    sha256: '228af30f80aa86bdd14415e559201c8ad0bdc185c89d64b24e597c43931d092c',
  },
  {
    endpoint: 'origin',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
    excessBand: 'Solar Soak',
    // Separate access review of the complete OTHER array, as for Flow.
    eligibilitySha256: '8ee68c71facabf4bfaca0bf778d8fad27c2e3f2cf4d3709f6142c60dff45765c',
    planId: 'ORI1139976SRE4@EME',
    lastUpdated: '2026-09-30T14:06:48.574Z',
    sha256: '2bc17a64c91181e7da03754a17095d36aa831839119aa27dc20357bd19e5cd5b',
  },
]

export function reviewedSolarSharer(
  item: DiscoveryCapture,
  reviews: readonly SolarSharerReview[] = solarSharerReviews,
) {
  const review = reviewedRevision(item, 'STANDING', reviews)
  if (!review) return null
  const {
    distributor,
    retailerDailyKWh,
    billingPeriodAverageKWhPerDay,
    retailerBatteryCharging,
    excessBand,
  } = review
  return {
    terms: {
      distributor,
      retailerDailyKWh,
      billingPeriodAverageKWhPerDay,
      retailerBatteryCharging,
    },
    excessBand,
  }
}
