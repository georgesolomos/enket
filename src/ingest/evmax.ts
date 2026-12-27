import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { evMaxFields } from '../home/catalogue.ts'
import { interpret } from '../interpret/rules.ts'
import type { Observation } from './credits.ts'
import { daily, timed } from './windows.ts'

const entries = z
  .array(
    timed('P1D', 'any').element.extend({
      startDate: z.iso.date().optional(),
      endDate: z.iso.date().optional(),
    }),
  )
  .length(2)

export function evMaxTerms({ detail: d, listing }: Observation) {
  const c = d.electricityContract
  const i = interpret(d)
  if (
    ['type', 'effectiveFrom', 'effectiveTo', 'geography'].some(
      (key) => !isDeepStrictEqual(listing[key], d[key]),
    ) ||
    !z.tuple([z.object({ type: z.literal('EXISTING_SMART_METER') })]).safeParse(c['eligibility'])
      .success ||
    i.vpp.participation !== 'not-indicated' ||
    i.clock !== 'AEST' ||
    c.tariffPeriod.some((p) => p['timeZone'] !== undefined)
  )
    throw Error('Unreviewed EVMax listing, clock or requirements')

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
      applies:
        from && through && from === outside.from && through === outside.through
          ? { from, through }
          : null,
      from: '16:00',
      until: '23:00',
      audPerKWh: published ? (peak.rates[0].unitPrice ?? null) : null,
      outsideAUDPerKWh: published ? (outside.rates[0].unitPrice ?? null) : null,
    },
  })
}
