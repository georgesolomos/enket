// Private checks for the single-window SA cohorts. Only a local timer and
// an explicit volume hypothesis enter the independent household calculation.
import { z } from 'zod'
import { juneCharging } from '../../src/home/midday.ts'
import { priceUnits } from '../../src/billing/money.ts'
import { onDate, timingFor } from '../../src/opportunities/window.ts'
import type { NormalisedOffer } from '../../src/offer.ts'
import { missingUnit, type Band } from '../../src/interpret/bands.ts'
import { windowShape } from '../discovery/population.ts'

const saturday = '2027-06-12'
const monday = '2027-06-14'

// As in P3, a wrapping band belongs to its starting day. Count unpriced
// and multiply covered minutes separately. A midnight fault need not
// invalidate an independently continuous daytime window.
export function joins(bands: Band[], date: string, exporting = false) {
  const previous = new Date(Date.parse(date) - 86400000).toISOString().slice(0, 10)
  const coverage = new Uint16Array(1440)
  for (const b of bands) {
    for (const w of b.windows!) {
      function add(day: string, startTime: string, endTime: string) {
        const span = onDate(
          { ...b, windows: [{ ...w, startTime, endTime }] },
          day,
          'inclusive',
          exporting,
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
function wording(c: NormalisedOffer['detail']['electricityContract'], band: Band) {
  const period = c.tariffPeriod[0]!
  const index = Number(band.path.split('/').at(-1))
  const note = descriptions.safeParse(period['timeOfUseRates']).data?.[index]?.description ?? ''
  const incentives = descriptions.safeParse(c['incentives']).data ?? []
  const claims = incentives
    .map((i) => i.description ?? '')
    .filter((s) => /\b(?:24|15)\s*kwh\b/i.test(s))
  // Diagnostics for this pinned archive. Never correct 11 pm to 11 am,
  // apply another offer's wording or pass through the original text.
  const expected = band.windows![0]!.startTime === '12:00' ? /\b12pm-3pm\b/i : /\b10am-4pm\b/i
  const hoursConflict = claims.some((s) => /\d\s*[ap]m\b/i.test(s) && !expected.test(s))
  const meterClock = typeof c['terms'] === 'string' && /ACST.*interval meter/i.test(c['terms'])
  const adjustment =
    typeof c['additionalFeeInformation'] === 'string' &&
    /AEST.*adjusted for local time/is.test(c['additionalFeeInformation'])
  return {
    hoursConflict,
    meterClock,
    adjustment,
    dailyMention: [note, ...claims].some(
      (s) => /\b(?:15|24)\s*kwh\b/i.test(s) && /per day|\/day|daily/i.test(s),
    ),
    generalOnlyMention: claims.some((s) =>
      /excluding controlled load|primary load|general usage/i.test(s),
    ),
    fairUse: claims.some((s) => /reasonable use/i.test(s)),
  }
}

export function generalCircuit(c: NormalisedOffer['detail']['electricityContract']) {
  const controlled = c['controlledLoad']
  return c['pricingModel'] === 'TIME_OF_USE' && controlled === undefined
    ? 'general'
    : c['pricingModel'] === 'TIME_OF_USE_CONT_LOAD' &&
        Array.isArray(controlled) &&
        controlled.length
      ? 'with-controlled-load'
      : null
}

export function excessPrice(band: Band) {
  const tail = band.rates[1]
  return band.rates.length === 2 &&
    tail?.measureUnit === 'KWH' &&
    tail.volume === undefined &&
    (priceUnits(tail.unitPrice) ?? 0n) > 0n
    ? tail.unitPrice
    : null
}

export function inclusiveSchedule(
  offer: NormalisedOffer,
  band: Band,
  dates: readonly string[],
  imports: Pick<NormalisedOffer['interpretation']['imports'], 'bands' | 'issues'> = offer
    .interpretation.imports,
) {
  const c = offer.detail.electricityContract
  return (
    offer.detail.planId.endsWith('@EME') &&
    c.tariffPeriod.length === 1 &&
    imports.bands.every(
      (b) =>
        b.windows?.every((w) => w.startTime < '24:00' && w.endTime < '24:00') &&
        b.startDate === band.startDate &&
        b.endDate === band.endDate,
    ) &&
    imports.issues.every((issue) => issue.reason === missingUnit) &&
    dates.every((date) => {
      const { gapMinutes, overlapMinutes } = joins(imports.bands, date)
      return !gapMinutes && !overlapMinutes
    })
  )
}

export function middayEvidence(offer: NormalisedOffer, at: string, excluded: boolean) {
  const p = offer.interpretation
  const shape = windowShape(p)
  if (shape !== 'daily-24kWh' && shape !== 'weekend-15kWh') return null
  const c = offer.detail.electricityContract
  const circuit = generalCircuit(c)
  const tier = p.freeImport[0]!
  const band = p.imports.bands.find((b) => b.path + '/rates/0' === tier.path)!
  const excess = excessPrice(band)
  const notes = wording(c, band)
  const clock = p.clock === 'LOCAL' || p.clock === 'AEST' ? p.clock : null
  const inclusive = inclusiveSchedule(offer, band, [saturday, monday])
  const facts = { shape, circuit, clock, inclusive, excessAUDPerKWh: excess, notes }
  const held = (reason: string) => ({ ...facts, reason, samples: null })
  if (excluded) return held('excluded')
  if (!clock || c.tariffPeriod[0]!['timeZone'] !== undefined) return held('clock')
  if (!inclusive) return held('schedule')
  const span = onDate(band, saturday, 'inclusive', false)
  const timing = span && timingFor(saturday, clock, 'Australia/Adelaide', span)
  const { effectiveFrom, effectiveTo } = offer.constraints
  if (
    !timing ||
    !effectiveFrom ||
    Date.parse(timing.dayStart) < Date.parse(effectiveFrom) ||
    effectiveTo === 'invalid' ||
    (effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(effectiveTo))
  )
    return held('revision')
  // Test the same clock on Monday even when the zero tier is absent.
  const weekday = timingFor(monday, clock, 'Australia/Adelaide', span)
  const mondayWindow =
    !weekday || (effectiveTo && Date.parse(weekday.nextDayStart) > Date.parse(effectiveTo))
      ? null
      : !!onDate(band, monday, 'inclusive', false)
  const from = timing.localStart.slice(11),
    until = timing.localEnd.slice(11)
  if (from < '10:00' || until > '16:00') return held('outside-model')
  const reason = notes.hoursConflict ? 'conflicting-hours' : !circuit ? 'circuit' : null
  const hours = { from, until, assumedDailyKWh: reason ? null : tier.volume! }
  const home = { postcode: '5000', solar: false, battery: true }
  return {
    ...facts,
    reason,
    samples: {
      saturday,
      monday,
      mondayWindow,
      light: juneCharging({ at, home }, hours, 1),
      heating: juneCharging({ at, home }, hours),
      withSolar: juneCharging({ at, home: { ...home, solar: true } }, hours),
    },
  }
}

type RecordWithWindow = { midday: ReturnType<typeof middayEvidence> }
export function middayCounts(rows: RecordWithWindow[]) {
  const all = rows.flatMap((r) => r.midday ?? [])
  function count(shape: 'daily-24kWh' | 'weekend-15kWh') {
    const group = all.filter((r) => r.shape === shape)
    const n = (check: (r: (typeof group)[number]) => boolean) => group.filter(check).length
    return {
      records: group.length,
      local: n((r) => r.clock === 'LOCAL'),
      aest: n((r) => r.clock === 'AEST'),
      general: n((r) => r.circuit === 'general'),
      controlled: n((r) => r.circuit === 'with-controlled-load'),
      continuous: n((r) => r.inclusive),
      excess: n((r) => r.excessAUDPerKWh !== null),
      dailyMention: n((r) => r.notes.dailyMention),
      generalOnlyMention: n((r) => r.notes.generalOnlyMention),
      fairUse: n((r) => r.notes.fairUse),
      meterClock: n((r) => r.notes.meterClock),
      adjustment: n((r) => r.notes.adjustment),
      hoursConflict: n((r) => r.notes.hoursConflict),
      physical: n((r) => !!r.samples),
      conditional: n((r) => !!r.samples?.heating.conditional),
      mondayWindow: n((r) => !!r.samples?.mondayWindow),
    }
  }
  return { noon: count('daily-24kWh'), weekend: count('weekend-15kWh') }
}
