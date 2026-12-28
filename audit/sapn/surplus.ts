// Private 27 December checks against the exact EME listings in study.md.
// Each permits a one-kWh sensitivity only, including for excluded records.
import { price } from '../../src/home/catalogue.ts'
import { surplusKWh } from '../../src/home/surplus.ts'
import { extract } from '../../src/interpret/bands.ts'
import { daily } from '../../src/ingest/windows.ts'
import { onDate, timingFor } from '../../src/opportunities/window.ts'
import { windowShape, type DiscoveryCapture } from '../discovery/population.ts'
import { joins } from './midday.ts'
import { reviewedRevision, type Revision } from './revision.ts'

export type ExportReview = Revision & {
  product: 'evmax' | 'easyev' | 'happy-hour' | 'happy-hour-ev' | 'happy-hour-plus'
}

export const exportReviews: readonly ExportReview[] = [
  {
    product: 'evmax',
    distributor: 'SA Power Networks',
    endpoint: 'covau',
    planId: 'COV1117615MRE3@EME',
    lastUpdated: '2026-09-30T14:08:00.190Z',
    sha256: 'a3c29fddb8f1275a931a76a7ade2b5305fed34650beb5b1fd539d32595f98158',
  },
  {
    product: 'happy-hour',
    distributor: 'SA Power Networks',
    endpoint: 'flow-power',
    planId: 'FP11199034MRE2@EME',
    lastUpdated: '2026-11-25T01:00:32.919Z',
    sha256: '76609fd3728c1c3c09717e3ad36169247d628d1836cfced57ba9fd890da45543',
  },
  {
    product: 'happy-hour',
    distributor: 'SA Power Networks',
    endpoint: 'flow-power',
    planId: 'FP11199031MRE2@EME',
    lastUpdated: '2026-11-25T01:00:32.837Z',
    sha256: '7eb5a72e3f75b112b28b4d6c3743fff1086552a6413ef968a34cd9fdf83f4263',
  },
  {
    product: 'happy-hour-ev',
    distributor: 'SA Power Networks',
    endpoint: 'flow-power',
    planId: 'FP11199062MRE2@EME',
    lastUpdated: '2026-11-25T01:00:32.476Z',
    sha256: 'a3daf69617451546a382ad366cde2b4d0ec5f6a7c368d1cc2c50f3b70e5625ba',
  },
  {
    product: 'happy-hour-ev',
    distributor: 'SA Power Networks',
    endpoint: 'flow-power',
    planId: 'FP11199061MRE2@EME',
    lastUpdated: '2026-11-25T01:00:32.214Z',
    sha256: 'b71672375d1b4b151b295949a36ae56e769e2cf0169183178ef6cd5760b1e1ea',
  },
  {
    product: 'happy-hour-plus',
    distributor: 'SA Power Networks',
    endpoint: 'flow-power',
    planId: 'FP11215332MRE1@EME',
    lastUpdated: '2026-11-03T14:05:18.953Z',
    sha256: '87afa882be2946d45d0a73c2d1cae8032db68154f66a70216bded694a84728f3',
  },
  {
    product: 'happy-hour-plus',
    distributor: 'SA Power Networks',
    endpoint: 'flow-power',
    planId: 'FP11215331MRE1@EME',
    lastUpdated: '2026-11-03T14:05:18.902Z',
    sha256: 'ba8d30f4294fd3aeac5ba3d8af07d0f9661a7cce634d43175f99a297dc1de633',
  },
  {
    product: 'easyev',
    distributor: 'SA Power Networks',
    endpoint: 'globird',
    planId: 'GLO1221661MRE1@EME',
    lastUpdated: '2026-11-29T14:05:28.708Z',
    sha256: 'a9f33ebe39d3b71e61c13926a11cf865978de360bbf539edf8845b67c09ec83f',
  },
  {
    product: 'easyev',
    distributor: 'SA Power Networks',
    endpoint: 'globird',
    planId: 'GLO1221660MRE1@EME',
    lastUpdated: '2026-11-29T14:05:28.705Z',
    sha256: '29e3c1e8a863d48b2a798cccd01cffcda1d5890e02f52ce97675dc0ef6b8935d',
  },
]

// Keep the 27 December retailer checks separate from the historical pilot
// screen and the source import classification. None decides eligibility.
const checks = {
  evmax: ['smart-meter', 'confirm-AEST'],
  easyev: ['smart-meter', 'ev-at-home', 'outside-hours-gap'],
  'happy-hour': ['closed-to-new-customers', 'meter', 'import-adjustment'],
  'happy-hour-ev': [
    'closed-to-new-customers',
    'solar-battery-ev',
    'smart-meter',
    'adjusted-imports',
  ],
  'happy-hour-plus': [
    'join-by-2026-12-31',
    'smart-meter-listed-despite-type-0',
    'two-way-tariff',
    'adjusted-imports',
    'owner-schedules-stored-solar',
  ],
} as const

const exportHours = {
  flow: ['17:30-21:29', '21:30-17:29'],
  easyev: ['16:00-22:59', '23:00-23:59'],
  evmax: ['16:00-22:59', '23:00-15:59'],
  'three-for-free': ['17:00-20:59', '21:00-16:59'],
  'battery-charge': ['18:00-20:59', '21:00-17:59'],
} as const

// Inspect complete contract days independently using EME inclusive ends.
export function exportSchedule(
  item: DiscoveryCapture,
  date: string,
  shape: keyof typeof exportHours,
) {
  const { constraints, interpretation: p } = item.offer
  // A reviewed tier hypothesis can explain the interpretation's overlap
  // warning. Structural extraction errors must still hold the comparison.
  const { bands, issues } = extract(item.offer.detail.electricityContract, 'export')
  const covau = shape === 'evmax'
  const easy = shape === 'easyev'
  const tiered = shape === 'flow'
  if (p.clock !== (covau ? 'AEST' : 'LOCAL')) return null
  if (
    p.exports.basis !== 'published' ||
    issues.length ||
    bands.length !== (tiered ? 3 : 2) ||
    bands.some(
      (b) =>
        b.payerType !== 'RETAILER' ||
        b.scheme !== 'OTHER' ||
        b.rates.length !== 1 ||
        b.rates[0]!.measureUnit !== 'KWH' ||
        !price.safeParse(b.rates[0]!.unitPrice).success,
    )
  )
    return null
  const [peakHours, outsideHours] = exportHours[shape]
  const peak = bands.filter((b) => daily(b.windows, peakHours))
  const first = peak.find((b) => b.rates[0]!.volume === (tiered ? 15 : undefined))
  const tail = tiered ? peak.find((b) => b.rates[0]!.volume === undefined) : null
  const outside = bands.find((b) => daily(b.windows, outsideHours))
  if (
    !first ||
    (tiered && !tail) ||
    !outside ||
    outside.rates[0]!.volume !== undefined ||
    (tiered && first.period !== 'P1D')
  )
    return null
  const span = onDate(first, date, 'inclusive', true)
  const timing = span && timingFor(date, p.clock, 'Australia/Adelaide', span)
  const { effectiveFrom, effectiveTo } = constraints
  if (
    !timing ||
    !effectiveFrom ||
    Date.parse(timing.dayStart) < Date.parse(effectiveFrom) ||
    effectiveTo === 'invalid' ||
    (effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(effectiveTo))
  )
    return null
  const { gapMinutes, overlapMinutes } = joins(bands, date, true)
  if (gapMinutes !== (easy ? 960 : 0) || overlapMinutes !== (tiered ? 240 : 0)) return null
  const from = timing.localStart.slice(11)
  const until = timing.localEnd.slice(11)
  return {
    date,
    from,
    until,
    gapMinutes,
    overlapMinutes,
    firstAUDPerKWh: first.rates[0]!.unitPrice,
    tailAUDPerKWh: tail?.rates[0]!.unitPrice ?? null,
    outsideAUDPerKWh: outside.rates[0]!.unitPrice,
  }
}

function sample(item: DiscoveryCapture, product: ExportReview['product'], date: string) {
  const easy = product === 'easyev'
  const tiered = product !== 'evmax' && !easy
  const schedule = exportSchedule(item, date, tiered ? 'flow' : product)
  if (!schedule) return null
  const { from, until, firstAUDPerKWh, tailAUDPerKWh, outsideAUDPerKWh } = schedule
  // Independent half-hour examples starting at noon or 16:00, with a
  // possible sale at 20:30. Never apportion a sample across a boundary.
  if (from < '12:30' || (from > '16:00' && from < '16:30') || from > '20:30' || until < '21:00')
    return null
  // EASYEV's midnight–16:00 gap stays in the structured schedule. Only
  // the separate noon illustration uses the reviewed "all other time" text.
  const direct = from <= '16:00' ? firstAUDPerKWh : outsideAUDPerKWh
  const later = tiered
    ? { remainingWh: 15000, firstAUDPerKWh, tailAUDPerKWh }
    : { sampleAUDPerKWh: firstAUDPerKWh }
  return {
    ...schedule,
    noonBasis: easy ? 'all-other-times-wording' : 'listed',
    noon: surplusKWh(outsideAUDPerKWh, later),
    at16: surplusKWh(direct, later),
    // Already exported in the window before 20:30, from any qualifying
    // source. Never stack the prices or give the battery a fresh tier.
    after14500Wh: tiered
      ? surplusKWh(direct, { remainingWh: 500, firstAUDPerKWh, tailAUDPerKWh })
      : null,
    after15000Wh: tiered
      ? surplusKWh(direct, { remainingWh: 0, firstAUDPerKWh, tailAUDPerKWh })
      : null,
  }
}

export function surplusEvidence(
  item: DiscoveryCapture,
  register: readonly ExportReview[] = exportReviews,
) {
  const { interpretation, constraints } = item.offer
  if (windowShape(interpretation) !== 'timed-export-only') return null
  const review = reviewedRevision(item, 'MARKET', register)
  const product = review?.product ?? null
  return {
    product,
    review: product && { asOf: '2026-12-27', checks: checks[product] },
    importBasis: interpretation.imports.basis,
    meterTypes: constraints.meterTypes,
    january: product && sample(item, product, '2027-01-12'),
    june: product && sample(item, product, '2027-06-12'),
  }
}

export function surplusCounts(
  rows: { surplus: ReturnType<typeof surplusEvidence>; screen: string }[],
) {
  const group = rows.filter((r) => r.surplus)
  return {
    records: group.length,
    excluded: group.filter((r) => r.screen === 'excluded').length,
    compared: group.filter((r) => r.surplus?.january && r.surplus.june).length,
    gaps: group.filter((r) => r.surplus?.january?.gapMinutes || r.surplus?.june?.gapMinutes).length,
    overlaps: group.filter(
      (r) => r.surplus?.january?.overlapMinutes || r.surplus?.june?.overlapMinutes,
    ).length,
    adjusted: group.filter((r) => r.surplus?.importBasis === 'adjusted').length,
    unresolved: group.filter((r) => r.surplus?.importBasis === 'unresolved').length,
  }
}
