// Additional noon shapes in the pinned SA archive. Test a stated daily
// quantity against the listed period without choosing a settlement rule.
import { z } from 'zod'
import { junePair } from '../../src/home/midday.ts'
import type { NormalisedOffer } from '../../src/offer.ts'
import { onDate, timingFor } from '../../src/opportunities/window.ts'
import { noonPeriod } from '../discovery/population.ts'
import { excessPrice, generalCircuit, inclusiveSchedule } from './midday.ts'

const dates = ['2027-06-12', '2027-06-13']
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

export function resetEvidence(offer: NormalisedOffer, at: string, excluded: boolean) {
  const p = offer.interpretation
  const period = noonPeriod(p)
  // The existing single-window study already covers daily import-only cases.
  if (!period || (period === 'P1D' && !p.timedExport.length)) return null
  const c = offer.detail.electricityContract
  const tier = p.freeImport[0]!
  const band = p.imports.bands.find((b) => b.path + '/rates/0' === tier.path)!
  const circuit = generalCircuit(c)
  const notes = wording(c)
  const conflict = period === 'P1Y' && notes.daily
  // Respect the prior revision-specific product page check in normalise.
  const hoursHold = offer.blockers.some(
    (b) => b.affects === 'imports' && b.path === '/electricityContract/tariffPeriod',
  )
  const facts = {
    period,
    circuit,
    notes,
    conflict,
    hoursHold,
    meterTypes: offer.constraints.meterTypes,
    excessAUDPerKWh: excessPrice(band),
  }
  const held = (reason: string) => ({ ...facts, reason, samples: null })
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
  const reason = hoursHold
    ? 'conflicting-hours'
    : !circuit
      ? 'circuit'
      : !notes.noon || !notes.daily
        ? 'wording'
        : null
  const hours = { from: '12:00', until: '15:00' }
  const volume = tier.volume!
  function compare(solar: boolean) {
    const input = { at, home: { postcode: '5000', solar, battery: true } }
    return {
      daily: junePair(input, hours, reason ? null : { dailyKWh: volume }),
      sharedFull: !reason && conflict ? junePair(input, hours, { sharedOpeningKWh: volume }) : null,
      sharedSpent: !reason && conflict ? junePair(input, hours, { sharedOpeningKWh: 0 }) : null,
    }
  }
  return { ...facts, reason, samples: { dates, heating: compare(false), withSolar: compare(true) } }
}

export function resetCounts(rows: { resets: ReturnType<typeof resetEvidence> }[]) {
  const group = rows.flatMap((r) => r.resets ?? [])
  const n = (check: (r: (typeof group)[number]) => boolean) => group.filter(check).length
  return {
    records: group.length,
    dailyPeriod: n((r) => r.period === 'P1D'),
    annualPeriod: n((r) => r.period === 'P1Y'),
    dailyMention: n((r) => r.notes.daily),
    resetConflict: n((r) => r.conflict),
    hoursHold: n((r) => r.hoursHold),
    controlled: n((r) => r.circuit === 'with-controlled-load'),
    physical: n((r) => !!r.samples),
    dailyExample: n((r) => !!r.samples?.heating.daily.conditional),
    alternatives: n((r) => !!r.samples?.heating.sharedFull),
  }
}
