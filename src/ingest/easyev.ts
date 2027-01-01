import { z } from 'zod'
import { interpret } from '../interpret/rules.ts'
import type { Observation } from './credits.ts'
import { daily, timed } from './windows.ts'

// GloBird Easy EV, audit/sapn/sales.md. The 26¢ monthly block
// belongs only to the separate circuit. Neither it nor the one-hour
// late credit can fill the export gap from midnight to 16:00.
const unpricedMinutes = 16 * 60
const separate = z.tuple([
  z.object({
    rateBlockUType: z.literal('singleRate'),
    timeOfUseRates: z.never().optional(),
    singleRate: z.object({
      period: z.literal('P1M'),
      rates: z.tuple([z.object({ measureUnit: z.literal('KWH'), unitPrice: z.literal('0.26') })]),
    }),
  }),
])

/**
 * Check the EV and meter requirements against the reviewed capture. Keep the late rate
 * confined to its listed hour, leaving midnight to 16:00 unpriced.
 */
export function easyEVTerms(
  { detail, sha256 }: Observation,
  controlledLoad: boolean,
  review: string | undefined,
) {
  // Both restrictions are prose in terms, absent from structured eligibility.
  // The review covers the full detail including the separate EV import incentive.
  if (review !== sha256) throw Error('Unreviewed EASYEV market terms')
  const c = detail.electricityContract
  const i = interpret(detail)
  if (
    !z.string().min(1).safeParse(c['terms']).success ||
    c['eligibility'] !== undefined ||
    i.vpp.participation !== 'not-indicated' ||
    i.clock !== 'LOCAL' ||
    c.tariffPeriod.some((p) => p['timeZone'] !== undefined) ||
    (controlledLoad && !separate.safeParse(c['controlledLoad']).success)
  )
    throw Error('Unreviewed EASYEV requirements or clock')

  const bands = timed('P1Y', 'any')
    .length(2)
    .parse(c['solarFeedInTariff'])
    .map((e) => e.timeVaryingTariffs[0])
  const evening = bands.find((b) => daily(b.timeVariations, '16:00-22:59'))
  const late = bands.find((b) => daily(b.timeVariations, '23:00-23:59'))
  const tiered = bands.some((band) => band.rates[0].volume !== undefined)
  if (!evening || !late || tiered) throw Error('Unreviewed EASYEV export schedule')

  const published = i.exports.basis === 'published'
  return {
    offerType: detail['type'],
    meterTypes: c['meterTypes'],
    requires: ['smart-meter', 'ev-at-home'],
    retailer: {
      basis: 'timed',
      clock: i.clock,
      period: evening.period,
      days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      applies: 'revision',
      from: '16:00',
      until: '23:00',
      audPerKWh: published ? (evening.rates[0].unitPrice ?? null) : null,
      listedOutside: {
        from: '23:00',
        until: '24:00',
        audPerKWh: published ? (late.rates[0].unitPrice ?? null) : null,
      },
      gapMinutes: unpricedMinutes,
      outsideAUDPerKWh: null,
    },
  }
}
