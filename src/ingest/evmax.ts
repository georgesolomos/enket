import { z } from 'zod'
import { evMaxFields } from '../home/catalogue.ts'
import { interpret } from '../interpret/rules.ts'
import type { Observation } from './credits.ts'
import { daily, timed } from './windows.ts'

// CovaU EVMax, audit/sapn/sales.md. A price on either side of
// 16:00 AEST needs the same inclusive dates on both records.
const smartMeter = z.tuple([z.object({ type: z.literal('EXISTING_SMART_METER') })])
const entries = z
  .array(
    timed('P1D', 'any').element.extend({
      startDate: z.iso.date().optional(),
      endDate: z.iso.date().optional(),
    }),
  )
  .length(2)

/**
 * Keep the two complementary export bands on their contract clock. The EV charging
 * incentive supplies no evidence about the volume eligible for a sale.
 */
export function evMaxTerms({ detail: d }: Observation) {
  const c = d.electricityContract
  const i = interpret(d)
  if (
    !smartMeter.safeParse(c['eligibility']).success ||
    i.vpp.participation !== 'not-indicated' ||
    i.clock !== 'AEST' ||
    c.tariffPeriod.some((p) => p['timeZone'] !== undefined)
  )
    throw Error('Unreviewed EVMax clock or requirements')

  const bands = entries.parse(c['solarFeedInTariff']).map((e) => ({
    from: e.startDate,
    through: e.endDate,
    ...e.timeVaryingTariffs[0],
  }))
  const peak = bands.find((b) => daily(b.timeVariations, '16:00-22:59'))
  const outside = bands.find((b) => daily(b.timeVariations, '23:00-15:59'))
  if (!peak || !outside || bands.some((b) => b.rates[0].volume !== undefined))
    throw Error('Unreviewed EVMax export schedule')

  const { from, through } = peak
  const sharedDates = from === outside.from && through === outside.through
  const published = i.exports.basis === 'published'
  return evMaxFields.parse({
    family: 'evmax',
    endpoint: 'covau',
    controlledLoad: false,
    meterTypes: c['meterTypes'],
    purchases: null,
    fairUseExampleKWh: null,
    government: [],
    retailer: {
      basis: 'timed',
      clock: i.clock,
      period: peak.period,
      days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      applies: sharedDates && from && through && from <= through ? { from, through } : null,
      from: '16:00',
      until: '23:00',
      audPerKWh: published ? (peak.rates[0].unitPrice ?? null) : null,
      outsideAUDPerKWh: published ? (outside.rates[0].unitPrice ?? null) : null,
    },
  })
}
