import { z } from 'zod'
import { revision, label, postcode, instant } from '../national/terms.ts'
import { keyInput, type Projection } from '../national/regions.ts'
import { canonical, hash } from './store.ts'

const owner = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    evidence: label,
    distributor: label,
    postcode,
    reviewedAt: instant,
  })
  .passthrough()
const prefix = 'owner-'

function readPlan(value: unknown, at: string) {
  const input = owner.parse(value)
  const { id, evidence, ...fields } = input
  const supplied = [
    'key',
    'sha256',
    'planId',
    'lastUpdated',
    'offerType',
    'failed',
    'kind',
    'controlledLoad',
    'imports',
    'importHold',
    'directAUDPerKWh',
    'sale',
    'reward',
    'payment',
    'automatic',
  ]
  if (supplied.some((k) => Object.hasOwn(fields, k))) throw Error('Unsupported owner field')
  if (Date.parse(input.reviewedAt) > Date.parse(at)) throw Error('Future owner review')
  const row = revision.parse({
    ...fields,
    key: '0'.repeat(64),
    sha256: hash(canonical({ id, evidence, ...fields })),
    planId: prefix + id,
    lastUpdated: null,
    offerType: 'manual',
    failed: false,
    kind: 'recurring',
    controlledLoad: false,
    imports: null,
    importHold: null,
    directAUDPerKWh: null,
    sale: null,
    reward: null,
    payment: null,
  })
  if (row.kind !== 'recurring' || !row.schedule || row.automatic || !row.supplyAUD)
    throw Error('Expected owner schedule')
  row.key = hash(keyInput(row, row.postcode))
  return row
}
function identity(r: Projection['rows'][number]) {
  return canonical([r.distributor, r.postcode, r.planId])
}

/** Apply the owner's complete private list of general-supply quotes to
 * existing network/postcode pairs. Rates are AUD per day and AUD per kWh.
 * Undefined preserves the previous edition. An explicit empty list
 * withdraws owner offers only. Source references stay in the private file. */
export function ownerPlans(networks: Projection[], input: unknown, at: string) {
  if (input === undefined) return networks
  const plans = z
    .array(z.unknown())
    .parse(input)
    .map((item) => readPlan(item, at))
  const index = new Map(plans.map((r) => [identity(r), r]))
  if (index.size !== plans.length) throw Error('Duplicate owner plan')
  const result = networks.map((p) => {
    const notices = [...p.notices]
    const rows = p.rows.filter((r) => {
      if (r.offerType !== 'manual' || !r.planId.startsWith(prefix)) return true
      if (p.shared?.some((g) => g.keys.includes(r.key)))
        throw Error('Owner plans must have one explicit postcode')
      const next = index.get(identity(r))
      if (next?.key !== r.key)
        notices.push({ postcode: r.postcode, key: r.key, reason: next ? 'replaced' : 'withdrawn' })
      return false
    })
    for (const row of plans) {
      if (row.distributor !== p.distributor) continue
      if (!p.sites.some((s) => s.postcode === row.postcode)) throw Error('Unknown owner postcode')
      if (notices.some((n) => n.key === row.key)) throw Error('Review withdrawn owner terms again')
      rows.push(row)
      index.delete(identity(row))
    }
    return { ...p, rows, notices }
  })
  if (index.size) throw Error('Unknown owner network')
  return result
}
