// The P7 classifier withholds both directions for the whole brand. Keep
// its screen intact. Only this reviewed standing revision supports the
// separate fixed-price question documented in study.md.
import { junePair } from '../../src/home/midday.ts'
import { solarSharerWindow } from '../../src/home/solar-sharer.ts'
import { daily } from '../../src/ingest/windows.ts'
import { extract, zero } from '../../src/interpret/bands.ts'
import { onDate, timingFor } from '../../src/opportunities/window.ts'
import type { DiscoveryCapture } from '../discovery/population.ts'
import { excessPrice, generalCircuit, inclusiveSchedule } from './midday.ts'
import { reviewedSolarSharer, type SolarSharerReview } from './solar-sharer.ts'

export const amberReviews: readonly SolarSharerReview[] = [
  {
    endpoint: 'amber',
    planId: 'AMB1127898SRE1@EME',
    lastUpdated: '2026-07-01T23:27:23.537Z',
    sha256: 'e4afe7b0117a9de28a0431f88911092385dab8b0c3db6d2a7a73315345817917',
    distributor: 'SA Power Networks',
    retailerDailyKWh: 24,
  },
]
const dates = ['2027-06-12', '2027-06-13'] as const

export function amberEvidence(
  item: DiscoveryCapture,
  at: string,
  register: readonly SolarSharerReview[] = amberReviews,
) {
  const { offer } = item
  const p = offer.interpretation
  if (item.capture.endpoint !== 'amber' || !p.freeImport.length) return null
  const c = offer.detail.electricityContract
  const review = reviewedSolarSharer(item, register)
  const facts = {
    pilotBasis: p.imports.basis,
    pilotSource: p.imports.source,
    meterTypes: offer.constraints.meterTypes,
    listedFixed: c['isFixed'] === true,
  }
  const hold = (reason: string) => ({ ...facts, reason, fixed: null, samples: null })
  if (!review) return hold('unreviewed')
  if (
    !facts.listedFixed ||
    typeof c['variation'] !== 'string' ||
    !/will not get access to the wholesale rate\./i.test(c['variation'])
  )
    return hold('pricing')
  const regulated = solarSharerWindow(review.terms, dates[0])
  if (
    !regulated ||
    !solarSharerWindow(review.terms, dates[1]) ||
    regulated.from !== '12:00' ||
    regulated.until !== '15:00' ||
    p.clock !== regulated.clock ||
    c.tariffPeriod[0]!['timeZone'] !== undefined
  )
    return hold('clock')
  if (generalCircuit(c) !== 'general') return hold('circuit')

  const imports = extract(c, 'import')
  const [tier] = p.freeImport
  const band = imports.bands.find((b) => b.path + '/rates/0' === tier?.path)
  if (
    p.freeImport.length !== 1 ||
    !tier ||
    !band ||
    tier.period !== 'P1D' ||
    tier.measureUnit !== 'KWH' ||
    tier.volume !== regulated.dailyKWh ||
    !daily(band.windows, '12:00-14:59') ||
    !inclusiveSchedule(offer, band, dates, imports)
  )
    return hold('schedule')
  const { effectiveFrom, effectiveTo } = offer.constraints
  for (const date of dates) {
    const span = onDate(band, date, 'inclusive', false)
    const timing = span && timingFor(date, regulated.clock, 'Australia/Adelaide', span)
    if (
      !timing ||
      !effectiveFrom ||
      Date.parse(timing.dayStart) < Date.parse(effectiveFrom) ||
      effectiveTo === 'invalid' ||
      (effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(effectiveTo))
    )
      return hold('revision')
  }

  const exports = extract(c, 'export')
  const [credit] = exports.bands
  const rate = credit?.rates[0]
  const fixed = {
    reviewedOn: '2026-12-27',
    marketExposure: false,
    smartMeter: 'confirm',
    optIn: 'required',
    smartShift: false,
    regulated,
    excessAUDPerKWh: excessPrice(band),
    retailerCreditAUDPerKWh:
      exports.bands.length === 1 &&
      credit?.payerType === 'RETAILER' &&
      !credit.windows &&
      credit.rates.length === 1 &&
      rate?.measureUnit === 'KWH' &&
      rate.volume === undefined &&
      zero(rate.unitPrice)
        ? rate.unitPrice
        : null,
  }
  const { from, until, dailyKWh } = regulated
  function sample(solarKW: number, middayKW?: number) {
    return junePair(
      {
        at,
        home: {
          postcode: '5000',
          solar: solarKW > 0,
          battery: true,
          ...(solarKW ? { solarKW } : {}),
        },
      },
      { from, until },
      { dailyKWh },
      middayKW,
    )
  }
  return {
    ...facts,
    reason: null,
    fixed,
    samples: {
      dates,
      batteryOnly: sample(0),
      solar5: sample(5),
      solar10: sample(10),
      lighterLoad: sample(0, 1.56),
      justShort: sample(0, 1.57),
    },
  }
}
