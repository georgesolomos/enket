import { z } from 'zod'
import type { Detail } from './source.ts'

// Exact all-day-week, monthly half-hour maximum at a daily rate.
// The January checks in audit/market/nation.md reconcile two conflicts:
// daily measurement beside an explicit monthly maximum, and a monthly
// charge label beside explicit daily multiplication. Do not extrapolate
// these readings to an unspecified unit, a seasonal peak, or a holiday.
const peak = z.object({
  days: z
    .array(z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']))
    .length(7)
    .refine((d) => new Set(d).size === 7),
  amount: z.string().regex(/^\d{1,12}(?:\.\d{1,18})?$/),
  startTime: z.string().regex(/^(?:1[6-9]|20):00$/),
  endTime: z.string().regex(/^(?:1[6-9]|2[0-2]):(?:00|59)$/),
  measureUnit: z.literal('KWH'),
  minDemand: z
    .string()
    .regex(/^0+(?:\.0+)?$/)
    .optional(),
  maxDemand: z.never().optional(),
  description: z.string(),
  displayName: z.string(),
  chargePeriod: z.enum(['MONTH', 'DAY']),
  measurementPeriod: z.enum(['MONTH', 'DAY']),
})
/** Return a supported maximum half-hour kW charge in AUD/kW/day
 * before GST. Unknown or conflicting demand components stay held. */
export function monthlyPeak(c: Detail['electricityContract']) {
  if (c.tariffPeriod.length !== 1) return
  const p = c.tariffPeriod[0]!
  const d = z.tuple([peak]).safeParse(p['demandCharges']).data?.[0]
  if (!d || !/[1-9]/.test(d.amount) || p['timeZone'] !== undefined) return
  const {
    description,
    startTime: from,
    endTime,
    amount: price,
    measurementPeriod,
    chargePeriod,
  } = d
  const until = Number(endTime.slice(0, 2)) + Number(endTime.endsWith('59'))
  if (
    c['timeZone'] === 'AEST' &&
    from === '17:00' &&
    until === 20 &&
    chargePeriod === 'DAY' &&
    measurementPeriod === 'DAY' &&
    /\$\/kW\/day/.test(d.displayName) &&
    /^A charge per day for the maximum half hourly demand between 5pm and 8pm in a calendar month \(or part thereof\) in a billing period\.$/.test(
      description,
    )
  )
    return { from, until: '20:00', price } as const
  if (
    c['timeZone'] === 'LOCAL' &&
    from === '16:00' &&
    until === 21 &&
    chargePeriod === 'MONTH' &&
    measurementPeriod === 'MONTH' &&
    /maximum demand recorded between 4:00pm to 9:00pm on any day during that month.*kW\/day rate is multiplied by the number of days in the billing month, and then multiplied by the maximum demand\.$/.test(
      description,
    )
  )
    return { from, until: '21:00', price } as const
  return
}
