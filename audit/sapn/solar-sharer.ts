// Private scope of the evidence reviewed in study.md. Classification is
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
export const solarSharerReviews: readonly SolarSharerReview[] = [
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
  const { distributor, retailerDailyKWh, billingPeriodAverageKWhPerDay, excessBand } = review
  return { terms: { distributor, retailerDailyKWh, billingPeriodAverageKWhPerDay }, excessBand }
}
