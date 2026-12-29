import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { z } from 'zod'
import { adelaide, openAdelaide } from './adelaide.ts'
import { hash, canonical } from '../ingest/store.ts'
import { createCatalogue, input } from '../../test/fixtures/catalogue.ts'
import { dailyFixtures, dailyOffer } from '../../test/fixtures/offers/daily.ts'
import { dailyProfile } from './pilot-daily.ts'

const offer = dailyOffer(dailyFixtures.alintaGeneral)
const pilot = createCatalogue(offer)
const source = input(offer).capture.sha256
const profile = dailyProfile(offer.selection.scope)!
const parse = () =>
  z.strictObject(adelaide).parse({ pilot, creditReviews: [], sources: [source], daily: [profile] })

describe('Adelaide evidence independent of file and catalogue hashes', () => {
  for (const [name, change] of [
    ['unrelated fixed-price exception', { fixedPriceReview: true, meterTypes: ['Type 0'] }],
    ['unexplained Type 0 meter', { meterTypes: ['Type 0'] }],
    ['missing area check', { eligibility: 'reviewed-other' }],
    [
      'unexplained billing period average',
      {
        solarSharer: {
          period: 'P1D',
          listedBlockKWh: 24,
          retailerDailyKWh: null,
          billingPeriodAverageKWhPerDay: 24,
        },
      },
    ],
    ['bad season', { season: { from: '01-01', through: '06-30' } }],
    ['missing smart meter check', { checks: ['meter'] }],
    ['unknown check', { checks: ['smart-meter', 'approve'] }],
    ['private citation', { journal: 'private' }],
    [
      'market entitlement',
      {
        offerType: 'MARKET',
        marketHours: 'listed',
        solarSharer: { period: 'P1D', listedBlockKWh: 24, retailerDailyKWh: 24 },
      },
    ],
    ['AEST without local review', { clock: 'AEST' }],
    [
      'unattached circuit dates',
      { controlledLoadDates: { from: '2026-01-01', through: '2026-12-31' } },
    ],
  ] as const)
    it('rejects ' + name, () =>
      assert.throws(() => adelaide.daily.parse([{ ...profile, ...change }])),
    )
  for (const [name, change, error] of [
    ['different source', (data) => (data.sources[0] = '0'.repeat(64)), /key mismatch/],
    ['missing evidence', (data) => data.daily.pop(), /Daily evidence/],
    [
      'other update',
      (data) => (data.daily[0]!.lastUpdated = '2026-12-01T00:00:00Z'),
      /Daily evidence/,
    ],
    [
      'different circuit',
      (data) => (data.daily[0]!.controlledLoadTypes = ['singleRate']),
      /Daily evidence/,
    ],
    ['changed excess', (data) => (data.daily[0]!.tail = '0.171'), /Daily evidence/],
    ['missing checks', (data) => (data.daily[0]!.checks = ['smart-meter']), /Unreviewed/],
  ] satisfies [string, (data: ReturnType<typeof parse>) => unknown, RegExp][])
    it('refuses ' + name, async () => {
      const data = parse()
      const pin = hash(canonical([pilot.catalogueId, data.daily]))
      change(data)
      await assert.rejects(openAdelaide(data, pin), error)
    })
})
