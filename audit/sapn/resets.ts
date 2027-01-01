// Keep the original import period for audit. Only verified Solar Sharer
// revisions can resolve a conflicting period using the regulated window.
import { z } from 'zod'
import { solarSharerWindow } from '../../src/home/solar-sharer.ts'
import { junePair } from '../../src/home/midday.ts'
import type { NormalisedOffer } from '../../src/offer.ts'
import { onDate, timingFor } from '../../src/opportunities/window.ts'
import { reviewedSolarSharer, type SolarSharerReview } from './solar-sharer.ts'
import { noonPeriod, type DiscoveryCapture } from '../discovery/population.ts'
import { excessPrice, generalCircuit, inclusiveSchedule } from './midday.ts'

const dates = ['2027-06-12', '2027-06-13'] as const
const incentive = z.tuple([z.object({ description: z.string() })])
function wording(c: NormalisedOffer['detail']['electricityContract']) {
  const note = incentive.safeParse(c['incentives']).data?.[0].description ?? ''
  return {
    daily: /\b24\s*kwhs?\/day\b/i.test(note),
    noon: /\b12pm(?:-| to )3pm every day\b/i.test(note),
    fairUse: /reasonable use/i.test(note),
    separateCharges: /controlled load charges still apply/i.test(note),
  }
}

export function resetEvidence(
  item: DiscoveryCapture,
  at: string,
  excluded: boolean,
  reviews?: readonly SolarSharerReview[],
) {
  const { offer } = item
  const p = offer.interpretation
  const period = noonPeriod(p)
  // The existing single-window study already covers daily import-only cases.
  if (!period || (period === 'P1D' && !p.timedExport.length)) return null
  const c = offer.detail.electricityContract
  const tier = p.freeImport[0]!
  const band = p.imports.bands.find((b) => b.path + '/rates/0' === tier.path)!
  const circuit = generalCircuit(c)
  const notes = wording(c)
  const sourceConflict = period === 'P1Y' && notes.daily
  // Reproduce the historical study only. The SA-specific guidance
  // subsequently confirmed the API hours (audit/market/estimates.md).
  const historical =
    offer.detail.brand === 'agl' &&
    offer.detail.planId === 'AGL1175228MRE2@EME' &&
    offer.detail.lastUpdated === '2026-12-09T04:45:24.881Z'
  const hoursHold =
    historical ||
    offer.blockers.some(
      (b) => b.affects === 'imports' && b.path === '/electricityContract/tariffPeriod',
    )
  const facts = {
    period,
    circuit,
    notes,
    sourceConflict,
    hoursHold,
    meterTypes: offer.constraints.meterTypes,
    excessAUDPerKWh: excessPrice(band),
  }
  const held = (reason: string) => ({ ...facts, reason, regulated: null, samples: null })
  if (excluded) return held('excluded')
  if (p.clock !== 'LOCAL' || c.tariffPeriod[0]!['timeZone'] !== undefined) return held('clock')
  if (!inclusiveSchedule(offer, band, dates)) return held('schedule')
  const { effectiveFrom, effectiveTo } = offer.constraints
  for (const date of dates) {
    const span = onDate(band, date, 'inclusive', false)!
    const timing = timingFor(date, p.clock, 'Australia/Adelaide', span)!
    if (
      !effectiveFrom ||
      Date.parse(timing.dayStart) < Date.parse(effectiveFrom) ||
      effectiveTo === 'invalid' ||
      (effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(effectiveTo))
    )
      return held('revision')
  }
  const reviewed = reviewedSolarSharer(item, reviews)?.terms ?? null
  const regulated = solarSharerWindow(reviewed, dates[0])
  // This replay only models two identical local noon windows within one determination.
  if (
    reviewed &&
    (!regulated ||
      !solarSharerWindow(reviewed, dates[1]) ||
      regulated.from !== '12:00' ||
      regulated.until !== '15:00')
  )
    return held('regulatory-scope')
  function hold() {
    if (hoursHold) return 'conflicting-hours'
    if (!circuit) return 'circuit'
    if (!notes.noon || !notes.daily) return 'wording'
    if (period === 'P1Y' && !regulated) return 'unverified-reset'
    return null
  }
  const reason = hold()
  const hours = regulated
    ? { from: regulated.from, until: regulated.until }
    : { from: '12:00', until: '15:00' }
  const dailyKWh = regulated?.dailyKWh ?? tier.volume!
  function compare(solar: boolean) {
    const input = { at, home: { postcode: '5000', solar, battery: true } }
    return junePair(input, hours, reason ? null : { dailyKWh })
  }
  return {
    ...facts,
    regulated,
    reason,
    samples: { dates, heating: compare(false), withSolar: compare(true) },
  }
}

export function resetCounts(rows: { resets: ReturnType<typeof resetEvidence> }[]) {
  const group = rows.flatMap((r) => r.resets ?? [])
  const n = (check: (r: (typeof group)[number]) => boolean) => group.filter(check).length
  return {
    records: group.length,
    dailyPeriod: n((r) => r.period === 'P1D'),
    annualPeriod: n((r) => r.period === 'P1Y'),
    dailyMention: n((r) => r.notes.daily),
    sourceConflict: n((r) => r.sourceConflict),
    regulatedDaily: n((r) => !!r.regulated),
    unresolvedReset: n((r) => r.sourceConflict && !r.regulated),
    hoursHold: n((r) => r.hoursHold),
    controlled: n((r) => r.circuit === 'with-controlled-load'),
    physical: n((r) => !!r.samples),
    dailyExample: n((r) => !!r.samples?.heating.conditional),
  }
}
