// Independent of the listed-volume studies. See solar-sharer.md for the evidence
// behind the two market products and the standing-offer reviews.
import { z } from 'zod'
import { priceUnits } from '../../src/billing/money.ts'
import { juneCharging } from '../../src/home/midday.ts'
import { solarSharerWindow } from '../../src/home/solar-sharer.ts'
import { timingFor } from '../../src/opportunities/window.ts'
import type { DiscoveryCapture } from '../discovery/population.ts'
import { generalCircuit, inclusiveSchedule } from './midday.ts'
import { reviewedRevision, type Revision } from './revision.ts'
import { reviewedSolarSharer, type SolarSharerReview } from './solar-sharer.ts'

const date = '2027-06-12'
export type MarketReview = Revision & { product: 'battery-charge' | 'set-and-forget' }
export const batteryChargeReviews = [
  {
    product: 'battery-charge',
    distributor: 'SA Power Networks',
    endpoint: 'origin',
    planId: 'ORI1202136MRE1@EME',
    lastUpdated: '2026-10-02T05:24:00.017Z',
    sha256: '04fa45cb38e7431668bf84a6f2d949b543c89aabe13dd68b1c8c3317d5da19f2',
  },
  {
    product: 'battery-charge',
    distributor: 'SA Power Networks',
    endpoint: 'origin',
    planId: 'ORI1202137MRE2@EME',
    lastUpdated: '2026-10-27T02:10:50.030Z',
    sha256: '76686f6b39a6e3713495739256e4ecfcf8310702252c7f6dde4ee868037b0d38',
  },
] as const satisfies readonly MarketReview[]
export const subscriptionReviews = [
  {
    product: 'set-and-forget',
    distributor: 'SA Power Networks',
    endpoint: 'engie',
    planId: 'ENG1230061MRE1@EME',
    lastUpdated: '2026-12-16T00:54:55.538Z',
    sha256: '4054c954f2b331db9a961b071efd54275b7da9f54c49b27cce9384933ef94eae',
  },
  {
    product: 'set-and-forget',
    distributor: 'SA Power Networks',
    endpoint: 'engie',
    planId: 'ENG1230062MRE1@EME',
    lastUpdated: '2026-12-16T00:54:55.424Z',
    sha256: 'b096676784da30a72407bb73744cc2ae2ec15723850efa7d032d33908ec832cf',
  },
] as const satisfies readonly MarketReview[]
const market = [...batteryChargeReviews, ...subscriptionReviews]

// Only use the band explicitly identified by the reviewed terms. An
// adjacent or similarly priced band supplies no evidence of an excess rate.
const names = z.array(z.object({ displayName: z.string().optional() }))
function excess({ offer }: DiscoveryCapture, name: string | undefined) {
  if (!name) return null
  const period = offer.detail.electricityContract.tariffPeriod[0]!
  const labels = names.safeParse(period['timeOfUseRates']).data
  const matches = offer.interpretation.imports.bands.filter(
    (b) => labels?.[Number(b.path.split('/').at(-1))]?.displayName === name,
  )
  const [band] = matches
  if (!band || matches.length !== 1 || band.rates.length !== 1) return null
  const rate = band.rates[0]!
  return rate.measureUnit === 'KWH' &&
    rate.volume === undefined &&
    (priceUnits(rate.unitPrice) ?? 0n) > 0n
    ? { band: name, path: band.path + '/rates/0', audPerKWh: rate.unitPrice }
    : null
}

export function volumeEvidence(
  item: DiscoveryCapture,
  at: string,
  excluded: boolean,
  reviews: { standing?: readonly SolarSharerReview[]; market?: readonly MarketReview[] } = {},
) {
  const { offer } = item
  const p = offer.interpretation
  const tiers = p.freeImport
  if (!tiers.length || tiers.some((t) => t.volume !== undefined)) return null
  const c = offer.detail.electricityContract
  const circuit = generalCircuit(c)
  const standing = reviewedSolarSharer(item, reviews.standing)
  const product = reviewedRevision(item, 'MARKET', reviews.market ?? market)?.product
  const facts = {
    date,
    circuit,
    meterTypes: offer.constraints.meterTypes,
    zeroBands: tiers.length,
    product: standing ? ('solar-sharer' as const) : (product ?? null),
  }
  const hold = (reason: string) => ({ ...facts, reason, daily: null, excess: null, samples: null })
  if (excluded) return hold('excluded')
  if (!standing && !product) return hold('unreviewed')
  if (!circuit) return hold('circuit')
  const managed = product === 'set-and-forget'
  if (p.clock !== (managed ? 'AEST' : 'LOCAL') || c.tariffPeriod[0]!['timeZone'] !== undefined)
    return hold('clock')
  const bands = p.imports.bands
  const first = tiers[0]!
  const band = bands.find((b) => b.path + '/rates/0' === first.path)
  if (!band || tiers.some((t) => t.status !== 'listed') || !inclusiveSchedule(offer, band, [date]))
    return hold('schedule')
  const timing = timingFor(date, p.clock, 'Australia/Adelaide', {
    startMinute: 0,
    endMinute: 1440,
  })!
  const { effectiveFrom, effectiveTo } = offer.constraints
  if (
    !effectiveFrom ||
    Date.parse(timing.dayStart) < Date.parse(effectiveFrom) ||
    effectiveTo === 'invalid' ||
    (effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(effectiveTo))
  )
    return hold('revision')
  // The subscription covers multiple zero bands. A monthly grid allowance
  // including VPP charging cannot become a self-directed daily refill.
  if (managed) {
    if (
      tiers.length < 2 ||
      tiers.length !== bands.length ||
      bands.some((b) => b.rates.length !== 1)
    )
      return hold('schedule')
    return hold('monthly-allowance-and-retailer-control')
  }

  const daily = standing
    ? solarSharerWindow(standing.terms, date)
    : {
        basis: 'battery-charge' as const,
        clock: 'LOCAL' as const,
        from: '11:00',
        until: '15:00',
        dailyKWh: 28,
      }
  const window = first.windows[0]!
  if (
    !daily ||
    tiers.length !== 1 ||
    band.rates.length !== 1 ||
    first.windows.length !== 1 ||
    window.startTime !== daily.from ||
    window.endTime !== '14:59' ||
    daily.until !== '15:00' ||
    window.days.length !== 7 ||
    new Set(window.days).size !== 7
  )
    return hold('window')
  const hours = { from: daily.from, until: daily.until, assumedDailyKWh: daily.dailyKWh }
  // Battery Charge lists net-metered solar. Keep the same two solar homes
  // for all five comparisons without asserting eligibility for either.
  function sample(solarKW: number) {
    return juneCharging(
      { at, home: { postcode: '5000', solar: true, solarKW, battery: true } },
      hours,
    )
  }
  return {
    ...facts,
    reason: null,
    daily,
    excess: excess(item, standing ? standing.excessBand : 'Overnight'),
    samples: { solar10: sample(10), solar5: sample(5) },
  }
}

export function volumeCounts(rows: { volume: ReturnType<typeof volumeEvidence> }[]) {
  const group = rows.flatMap((r) => r.volume ?? [])
  const n = (check: (r: (typeof group)[number]) => boolean) => group.filter(check).length
  return {
    records: group.length,
    multipleBands: n((r) => r.zeroBands > 1),
    regulatedDaily: n((r) => r.daily?.basis === 'solar-sharer-2026-27'),
    marketDaily: n((r) => r.daily?.basis === 'battery-charge'),
    managedMonthly: n((r) => r.reason === 'monthly-allowance-and-retailer-control'),
    controlled: n((r) => r.circuit === 'with-controlled-load'),
    excess: n((r) => !!r.excess),
    physical: n((r) => !!r.samples),
    conditional: n((r) => !!r.samples?.solar10.conditional),
  }
}
