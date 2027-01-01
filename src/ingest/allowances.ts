import { z } from 'zod'
import { digest, instant, label, type Recurring } from '../national/terms.ts'

const record = z.strictObject({
  planId: label,
  endpoint: label,
  distributor: label,
  offerType: z.enum(['STANDING', 'MARKET']),
  sha256: digest,
  lastUpdated: instant,
  reviewedAt: instant,
  evidence: z.url(),
  from: z.enum(['11:00', '12:00']),
  until: z.enum(['14:00', '15:00']),
  firstKWh: z.int().min(1).max(10000),
  battery: z.boolean(),
  overnightExcess: z.boolean(),
})
type Evidence = z.infer<typeof record>
const identity = (r: Pick<Recurring, 'endpoint' | 'planId' | 'distributor'>) =>
  JSON.stringify([r.endpoint, r.planId, r.distributor])

function freeBands(r: Recurring, d: Evidence) {
  const s = r.schedule
  if (
    !s ||
    s.clock !== 'LOCAL' ||
    r.sha256 !== d.sha256 ||
    r.lastUpdated !== d.lastUpdated ||
    r.offerType !== d.offerType ||
    Date.parse(d.reviewedAt) > Date.parse(r.reviewedAt)
  )
    return
  const free = s.buy.periods.filter((p) => p.price !== null && !Number(p.price))
  if (
    !free.length ||
    free.some((p) => p.from !== d.from || p.until !== d.until || p.allowance !== null)
  )
    return
  // A split week may repeat the same window across different paid
  // shoulders. Require every day in every seasonal block to qualify.
  const seasons = new Set(s.buy.periods.map((p) => JSON.stringify(p.season)))
  for (const season of seasons) {
    const days = free.filter((p) => JSON.stringify(p.season) === season).map((p) => p.days)
    if (!days.includes('daily') && !(days.includes('weekdays') && days.includes('weekends'))) return
  }
  return free
}

// Use a named overnight price only where the whole night agrees.
// Otherwise the first tranche is still usable, with an unknown tail.
function overnight(r: Recurring) {
  const buy = r.schedule!.buy
  if (!buy.default || buy.periods.some((p) => p.from < '06:00' || p.until > '22:00' || p.season))
    return null
  return buy.default
}

/** Resolve a daily general-use free tranche from private evidence
 * for a single revision and network. Leave the excess unknown unless
 * the same terms explicitly link it to a constant overnight price.
 * No decision grants access, control, or export permission. */
export function dailyAllowances(value: unknown, changed: Set<string>) {
  const decisions = z.array(record).parse(value)
  const index = new Map(decisions.map((d) => [identity(d), d]))
  if (index.size !== decisions.length) throw Error('Duplicate daily allowance')
  return (r: Recurring) => {
    const d = index.get(identity(r))
    if (!d || !r.automatic) return
    const free = freeBands(r, d)
    if (!free) {
      r.automatic.holds.push('recheck changed free allowance')
      changed.add(r.sha256)
      return
    }
    const excess = d.overnightExcess ? overnight(r) : null
    for (const b of free) b.allowance = { firstKWh: d.firstKWh, excess }
    if (d.battery && !r.requires.includes('battery')) r.requires.push('battery')
    r.checks = r.checks.filter((c) => c !== 'confirm free allowance and excess rate')
    if (!r.checks.includes('smart meter')) r.checks.push('smart meter')
    r.checks.push('confirm daily allowance and battery access')
    if (excess === null)
      r.checks.push('excess price unknown if the household exceeds the allowance')
  }
}
