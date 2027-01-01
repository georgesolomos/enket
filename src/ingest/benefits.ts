import { z } from 'zod'
import { digest, instant, label, type Recurring } from '../national/terms.ts'

const decision = z.strictObject({
  endpoint: label,
  planId: label,
  lastUpdated: instant,
  distributor: label,
  sha256: digest,
  evidence: z.url(),
  requiresBattery: z.literal(true).optional(),
  // The archived volume can be an annual figure under a daily label.
  // Only exact checked bytes may replace that contradictory observation.
  shared: z
    .strictObject({
      clock: z.enum(['LOCAL', 'AEST']),
      firstKWh: z.int().positive().max(10000),
      price: z.string(),
      tail: z.string(),
      correctVolume: z.boolean(),
    })
    .optional(),
  reviewedAt: instant,
  from: z.string().regex(/^(?:1[6-9]|2[0-2]):00$/),
  until: z.string().regex(/^(?:1[7-9]|2[0-3]):00$/),
})
const identity = (r: Pick<Recurring, 'endpoint' | 'distributor' | 'planId'>) =>
  JSON.stringify([r.endpoint, r.planId, r.distributor])

type Decision = z.infer<typeof decision>
type Schedule = NonNullable<Recurring['schedule']>
type Sell = Schedule['sell']

function applies(r: Recurring, d: Decision) {
  return (
    d.lastUpdated === r.lastUpdated &&
    d.sha256 === r.sha256 &&
    Date.parse(d.reviewedAt) <= Date.parse(r.reviewedAt) &&
    r.offerType === 'MARKET' &&
    r.vpp === 'not-indicated' &&
    r.retailerControl === 'not-indicated' &&
    r.schedule?.clock === (d.shared?.clock ?? 'LOCAL')
  )
}

function matchesTier(sell: Sell, band: Sell['periods'][number], shared: Decision['shared']) {
  const tier = band.allowance
  if (!shared) return tier === undefined
  if (!tier || tier === 'uncapped' || tier.second) return false
  return (
    tier.firstKWh === shared.firstKWh &&
    band.price === shared.price &&
    tier.excess === shared.tail &&
    sell.default === shared.tail
  )
}

function matchesWindow(sell: Sell, d: Decision) {
  const [band] = sell.periods
  if (!band || sell.periods.length !== 1 || band.days !== 'daily' || band.season) return
  if (band.from !== d.from || band.until !== d.until || d.from >= d.until) return
  if (band.price === null || sell.default === null || Number(band.price) <= Number(sell.default))
    return
  if (!matchesTier(sell, band, d.shared)) return
  return band
}

function resolved(r: Recurring, d: Decision) {
  const schedule = r.schedule
  if (!schedule || !applies(r, d)) return
  const correction =
    d.shared?.correctVolume &&
    !schedule.sell.periods.length &&
    schedule.sell.default === null &&
    r.creditDates === null
  let sell = schedule.sell
  if (correction && d.shared) {
    const { price, tail, firstKWh } = d.shared
    sell = {
      default: tail,
      periods: [
        {
          days: 'daily',
          from: d.from,
          until: d.until,
          price,
          allowance: { firstKWh, excess: tail },
        },
      ],
    }
  }

  const period = matchesWindow(sell, d)
  if (!period) return
  return { period, schedule, correction, sell }
}

/** Bind self-scheduled stored solar to the exact checked source and local
 * evening window. Refuse changes to the evidence or scope. This cannot
 * override enrolment, a control hold, or a household veto. */
export function storedBenefits(value: unknown, changed?: Set<string>) {
  const decisions = z.array(decision).parse(value)
  const index = new Map(decisions.map((r) => [identity(r), r]))
  if (index.size !== decisions.length) throw Error('Duplicate benefit')
  return (r: Recurring) => {
    const d = index.get(identity(r))
    if (!d) return
    const result = resolved(r, d)
    if (!result) {
      if (!changed || !r.automatic) throw Error('Changed stored export evidence')
      changed.add(r.sha256)
      r.automatic.holds.push('recheck changed stored export evidence')
      return
    }
    const { schedule, period, correction, sell } = result
    if (correction) {
      schedule.sell = sell
      r.creditDates = 'revision'
      r.checks = r.checks.filter((c) => c !== 'export credit unresolved')
      r.checks.push('daily export limit from the current product terms')
    }
    if (d.shared) {
      schedule.sharedExportTier = 'direct-first'
      r.checks.push('check meter, contract clock, and shared direct and battery export limit')
    }
    if (d.requiresBattery) {
      if (!r.requires.includes('battery')) r.requires.push('battery')
      if (!r.checks.includes('smart meter')) r.checks.push('smart meter')
    }
    schedule.stored = { default: null, periods: [{ ...period }] }
    r.checks = r.checks.filter((c) => c !== 'direct exports only, no government scheme')
    r.checks.push('confirm self-scheduled solar battery exports and no government scheme')
  }
}
