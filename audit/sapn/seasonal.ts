// Private follow-up to the 26 December study. Separate the AEST tariff
// calendar from Adelaide's clock changes and the monthly household inputs.
import { z } from 'zod'
import { middayCharging } from '../../src/home/midday.ts'
import { onDate, timingFor } from '../../src/opportunities/window.ts'
import { missingUnit, type Band } from '../../src/interpret/bands.ts'
import type { NormalisedOffer } from '../../src/offer.ts'
import { seasonalPair } from '../discovery/population.ts'
import { excessPrice, generalCircuit } from './midday.ts'

const dates = [
  '2027-01-12',
  '2027-04-03',
  '2027-04-04',
  '2027-04-30',
  '2027-05-01',
  '2027-06-12',
  '2027-07-12',
  '2027-08-12',
  '2027-09-30',
  '2027-10-01',
  '2027-10-02',
  '2027-10-03',
]

// As in P3, a wrapping band belongs to its starting day. Count unpriced
// and multiply covered minutes separately. A midnight fault need not
// invalidate an independently continuous daytime window.
function joins(bands: Band[], date: string) {
  const previous = new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10)
  const coverage = new Uint16Array(1440)
  for (const b of bands) {
    for (const w of b.windows!) {
      function add(day: string, startTime: string, endTime: string) {
        const span = onDate(
          { ...b, windows: [{ ...w, startTime, endTime }] },
          day,
          'inclusive',
          false,
        )
        if (span) for (let i = span.startMinute; i < span.endMinute; i++) coverage[i]!++
      }
      if (w.startTime <= w.endTime) add(date, w.startTime, w.endTime)
      else {
        add(date, w.startTime, '23:59')
        add(previous, '00:00', w.endTime)
      }
    }
  }
  return {
    gapMinutes: coverage.filter((n) => !n).length,
    overlapMinutes: coverage.filter((n) => n > 1).length,
    // Include both neighbours of either zero band.
    daytimeContinuous: coverage.subarray(600, 1020).every((n) => n === 1),
  }
}

const descriptions = z.array(z.object({ description: z.string().optional() }))
function bandFacts(offer: NormalisedOffer, band: Band) {
  const path = band.path.split('/')
  const period = offer.detail.electricityContract.tariffPeriod[Number(path[3])]!
  const note = descriptions.safeParse(period['timeOfUseRates']).data?.[Number(path[5])]?.description
  const expected =
    band.startDate === '10-01'
      ? /^Oct\s*-\s*Apr,\s*11:00\s*-\s*15:00\s*\(AEST\)$/i
      : /^May\s*-\s*Sep,\s*12:00\s*-\s*16:00\s*\(AEST\)$/i
  return {
    path: band.path,
    from: band.startDate,
    through: band.endDate,
    hoursMatch: expected.test(note ?? ''),
    excessAUDPerKWh: excessPrice(band),
  }
}

export function seasonalEvidence(offer: NormalisedOffer, at: string, excluded: boolean) {
  const p = offer.interpretation
  if (!seasonalPair(p)) return null
  const c = offer.detail.electricityContract
  const { effectiveFrom, effectiveTo, terms, eligibility } = offer.constraints
  const bands = p.freeImport.map(
    (t) => p.imports.bands.find((b) => b.path + '/rates/0' === t.path)!,
  )
  const circuit = generalCircuit(c)
  const termsAEST = /\bare billed in AEST\.$/i.test(terms ?? '')
  const facts = {
    circuit,
    termsAEST,
    homeBusinessOnly:
      eligibility?.some((e) => /only available to home business/i.test(String(e['description']))) ??
      null,
    smartMeter: eligibility?.some((e) => e['type'] === 'EXISTING_SMART_METER') ?? null,
    bands: bands.map((b) => bandFacts(offer, b)),
  }
  const held = (reason: string) => ({ ...facts, reason, samples: null })
  if (excluded) return held('excluded')
  if (p.clock !== 'AEST' || c.tariffPeriod.some((t) => t['timeZone'] !== undefined))
    return held('clock')
  if (
    !p.planId.endsWith('@EME') ||
    c.tariffPeriod.length !== 2 ||
    p.imports.issues.some((i) => i.reason !== missingUnit) ||
    !p.imports.bands.every((b) =>
      b.windows?.every(
        (w) =>
          w.startTime < '24:00' &&
          w.endTime < '24:00' &&
          w.days.length === 7 &&
          new Set(w.days).size === 7,
      ),
    )
  )
    return held('schedule')

  const home = { postcode: '5000', solar: false, battery: true }
  const samples = dates.map((date) => {
    const schedule = joins(p.imports.bands, date)
    const active = bands.flatMap((band, i) => {
      const span = onDate(band, date, 'inclusive', false)
      return span ? [{ band, span, facts: facts.bands[i]! }] : []
    })
    const skip = (reason: string) => ({ date, ...schedule, reason, comparison: null })
    if (active.length !== 1 || !schedule.daytimeContinuous) return skip('schedule')
    const current = active[0]!
    const timing = timingFor(date, 'AEST', 'Australia/Adelaide', current.span)!
    if (
      !effectiveFrom ||
      Date.parse(timing.dayStart) < Date.parse(effectiveFrom) ||
      effectiveTo === 'invalid' ||
      (effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(effectiveTo))
    )
      return skip('revision')
    // The archive has no incentive giving a second reset or qualifying
    // the circuit. Changed wording requires another check before splitting.
    const reason = !circuit
      ? 'circuit'
      : !termsAEST || !current.facts.hoursMatch || c['incentives'] !== undefined
        ? 'wording'
        : null
    const hours = {
      from: timing.localStart.slice(11),
      until: timing.localEnd.slice(11),
      assumedDailyKWh: reason ? null : current.band.rates[0]!.volume!,
    }
    const month = Number(date.slice(5, 7))
    const fixed = { ...hours, timer: { from: '11:30', until: '14:30' } }
    const both = { at, home: { ...home, solar: true } }
    return {
      date,
      ...schedule,
      reason,
      comparison: {
        path: current.band.path,
        timing,
        light: middayCharging({ at, home }, hours, month, 1),
        heating: middayCharging({ at, home }, hours, month),
        commonTimer: middayCharging({ at, home }, fixed, month),
        withSolar: middayCharging(both, hours, month),
        solarCommonTimer: middayCharging(both, fixed, month),
      },
    }
  })
  return { ...facts, reason: null, samples }
}

export function seasonalCounts(rows: { seasonal: ReturnType<typeof seasonalEvidence> }[]) {
  const group = rows.flatMap((r) => r.seasonal ?? [])
  const n = (check: (r: (typeof group)[number]) => boolean) => group.filter(check).length
  return {
    records: group.length,
    general: n((r) => r.circuit === 'general'),
    controlled: n((r) => r.circuit === 'with-controlled-load'),
    smartMeter: n((r) => !!r.smartMeter),
    homeBusinessOnly: n((r) => !!r.homeBusinessOnly),
    wording: n((r) => r.termsAEST && r.bands.every((b) => b.hoursMatch)),
    bothExcess: n((r) => r.bands.every((b) => b.excessAUDPerKWh !== null)),
    physicalAllDates: n((r) => !!r.samples?.every((s) => s.comparison)),
    conditionalAllDates: n((r) => !!r.samples?.every((s) => s.comparison?.heating.conditional)),
  }
}
