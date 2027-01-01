import { z } from 'zod'
import { revision, label, postcode, instant } from '../national/terms.ts'
import { keyInput, sharedAreas, type Projection } from '../national/regions.ts'
import { canonical, hash } from './store.ts'

const owner = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    evidence: label,
    distributor: label,
    postcode,
    additionalPostcodes: z.array(postcode).optional(),
    reviewedAt: instant,
  })
  .passthrough()
const prefix = 'owner-'

function readPlan(value: unknown, at: string) {
  const input = owner.parse(value)
  const { id, evidence, additionalPostcodes = [], ...fields } = input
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
  return { row, codes: [row.postcode, ...additionalPostcodes] }
}
type Entry = ReturnType<typeof readPlan>
type Row = Projection['rows'][number]
function identity(r: Row, code: string) {
  return canonical([r.distributor, code, r.planId])
}

function replacePlans(p: Projection, plans: Entry[]) {
  const sites = new Set(p.sites.map((s) => s.postcode))
  const index = new Map<string, string>()
  const removed = new Set(p.notices.map((n) => n.key))
  for (const { row, codes } of plans) {
    for (const code of codes) {
      if (!sites.has(code)) throw Error('Unknown owner postcode')
      const id = identity(row, code)
      if (index.has(id)) throw Error('Duplicate owner plan')
      const key = hash(keyInput(row, code))
      if (removed.has(key)) throw Error('Review withdrawn owner terms again')
      index.set(id, key)
    }
  }
  const areas = sharedAreas(p)
  const notices = [...p.notices]
  const previous = new Set<string>()
  const rows = p.rows.filter((r) => {
    if (r.offerType !== 'manual' || !r.planId.startsWith(prefix)) return true
    previous.add(r.key)
    for (const code of [r.postcode, ...(areas.get(r.key) ?? [])]) {
      const next = index.get(identity(r, code))
      const key = hash(keyInput(r, code))
      if (next !== key)
        notices.push({ postcode: code, key, reason: next ? 'replaced' : 'withdrawn' })
    }
    return false
  })
  const { shared: groups, ...base } = p
  const shared = (groups ?? [])
    .map((g) => ({ ...g, keys: g.keys.filter((k) => !previous.has(k)) }))
    .filter((g) => g.keys.length)
  for (const { row, codes } of plans) {
    rows.push(row)
    if (codes.length > 1) shared.push({ keys: [row.key], postcodes: codes.slice(1) })
  }
  return { ...base, rows, notices, ...(shared.length && { shared }) }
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
  const known = new Set(networks.map((p) => p.distributor))
  if (plans.some(({ row }) => !known.has(row.distributor))) throw Error('Unknown owner network')
  return networks.map((p) =>
    replacePlans(
      p,
      plans.filter(({ row }) => row.distributor === p.distributor),
    ),
  )
}
