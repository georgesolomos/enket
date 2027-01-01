import { z } from 'zod'
import { digest, instant, label, type Recurring } from '../national/terms.ts'

const decision = z.strictObject({
  endpoint: label,
  planId: label,
  lastUpdated: instant,
  distributor: label,
  sha256: digest,
  evidence: z.url(),
  reviewedAt: instant,
  from: z.string().regex(/^(?:1[6-9]|2[0-2]):00$/),
  until: z.string().regex(/^(?:1[7-9]|2[0-3]):00$/),
})
const identity = (r: Pick<Recurring, 'endpoint' | 'distributor' | 'planId'>) =>
  JSON.stringify([r.endpoint, r.planId, r.distributor])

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
    const schedule = r.schedule
    const bands = schedule?.sell.periods
    const period = bands?.[0]
    if (
      d.lastUpdated !== r.lastUpdated ||
      d.sha256 !== r.sha256 ||
      Date.parse(d.reviewedAt) > Date.parse(r.reviewedAt) ||
      r.offerType !== 'MARKET' ||
      r.vpp !== 'not-indicated' ||
      r.retailerControl !== 'not-indicated' ||
      !schedule ||
      schedule.clock !== 'LOCAL' ||
      !period ||
      bands.length !== 1 ||
      period.allowance !== undefined ||
      period.days !== 'daily' ||
      period.season ||
      d.from !== period.from ||
      d.until !== period.until ||
      d.from >= d.until ||
      period.price === null ||
      schedule.sell.default === null ||
      Number(period.price) <= Number(schedule.sell.default)
    ) {
      if (!changed || !r.automatic) throw Error('Changed stored export evidence')
      changed.add(r.sha256)
      r.automatic.holds.push('recheck changed stored export evidence')
      return
    }
    schedule.stored = { default: null, periods: [{ ...period }] }
    r.checks = r.checks.filter((c) => c !== 'direct exports only, no government scheme')
    r.checks.push('confirm self-scheduled solar battery exports and no government scheme')
  }
}
