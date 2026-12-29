import assert from 'node:assert/strict'
import type { HomeRequest } from '../../src/national/request.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import type { createStaticCatalogue } from '../../src/national/snapshot.ts'
import {
  at,
  dates,
  identity,
  network,
  recurring,
  strategy,
  timer,
  type Area,
} from '../fixtures/national.ts'
import { edition } from './edition.ts'
import { hash, canonical } from '../../src/ingest/store.ts'
import type { Projection } from '../../src/national/regions.ts'

const west = { postcode: '6001', distributor: 'Western Power' }
const east = { postcode: '5001', distributor: 'SA Power Networks' }
const locations = [west, east].map(({ postcode, distributor }) => ({
  postcode,
  networks: [distributor],
}))
function projection(area: Area): Projection {
  const { postcode, distributor } = area
  const rename = area === east
  const first = recurring(area, 'A')
  if (rename) Object.assign(first, identity(area, 'RENAMED', 'other'))
  const site = {
    postcode,
    zone: rename ? ('Australia/Adelaide' as const) : ('Australia/Perth' as const),
    solarYield: Array<number>(12).fill(6),
  }
  return { sites: [site], distributor, rows: [first, timer(area), strategy(area)], notices: [] }
}
type Reply = ReturnType<ReturnType<typeof createStaticCatalogue>['compare']>
type Visit = (
  query: HomeRequest,
  refresh: boolean,
  failure?: { refresh: RegExp },
) => Promise<Reply | { failed: true }>

export async function portability(files: Map<string, string>, visit: Visit) {
  const left = projection(west),
    right = projection(east)
  const base = left.rows[0]!,
    other = right.rows[0]!
  const next = {
    ...recurring(west, 'NEW'),
    supplyAUD: '0.90',
    imports: null,
    directAUDPerKWh: null,
    schedule: {
      clock: 'LOCAL' as const,
      buy: {
        default: '0.20',
        periods: [
          {
            days: 'daily' as const,
            from: '11:00',
            until: '15:00',
            price: '0',
            allowance: { firstKWh: 24, excess: null },
          },
          { days: 'daily' as const, from: '16:00', until: '20:00', price: '0.40' },
        ],
      },
      sell: { default: '0.04', periods: [] },
    },
  }
  let previous: string | undefined
  let sequence = 1
  async function install(invalid = false) {
    const data = await buildRegionalRelease({
      ...dates,
      locations,
      networks: [network(left), network(right)],
    })
    if (invalid) {
      const body = JSON.parse(data.files[west.distributor]!)
      body.projection.rows[0].supplyAUD = '0.01'
      const edited = canonical(body)
      data.files[west.distributor] = edited
      data.manifest.files[0]!.sha256 = hash(edited)
    }
    const responses = edition(data, previous, sequence)
    for (const [path, body] of responses) files.set(path, body)
    if (!invalid) {
      previous = JSON.parse(responses.get('/v1/latest.json')!).snapshot
      sequence++
    }
  }
  const home = { postcode: west.postcode, solar: true, battery: true }
  const q = { at, home }
  const read = async (query: HomeRequest, refresh = true) => {
    const reply = await visit(query, refresh)
    assert.ok('result' in reply && reply.result)
    return reply.result.comparison
  }
  await install()
  const a = await read(q)
  const b = await read({ ...q, home: { ...home, postcode: east.postcode } })
  assert.equal(a.comparison.displayKeys.length, 3)
  assert.equal(b.comparison.displayKeys.length, 3)
  assert.deepEqual(a.comparison.comparableKeys, [base.key])
  assert.deepEqual(b.comparison.comparableKeys, [other.key])
  assert.equal(a.versions[base.key]?.annualAUD.status, 'indicative')
  assert.deepEqual(a.versions[base.key]?.annualAUD, b.versions[other.key]?.annualAUD)
  left.rows.push(next)
  await install()
  const added = await read({ ...q, current: base.key })
  assert.equal(added.reference?.status, 'indicative')
  assert.equal(added.reference.savingsAUD[next.key], '40.15')
  assert.equal(added.comparison.annualPick, next.key)
  const manual = {
    ...west,
    name: 'private-marker',
    supplyAUD: '1',
    usageAUDPerKWh: '0.30',
    directAUDPerKWh: '0',
    periods: {
      buy: [{ days: 'weekdays' as const, from: '19:00', until: '23:00', price: '0.50' }],
      sell: [{ days: 'daily' as const, from: '11:15', until: '13:45', price: '0.25' }],
    },
  }
  const bill = await read({ ...q, manual }, false)
  assert.equal(bill.reference?.status, 'indicative')
  assert.equal(bill.comparison.annualPick, next.key)
  await install(true)
  assert.deepEqual(await visit(q, true, { refresh: /Unreviewed projection/ }), { failed: true })
  const saved = { ...q, current: next.key, starredKeys: [next.key] }
  const retained = await read({ ...saved, home: { ...home, exportLimitKW: 0 } }, false)
  assert.equal(retained.comparison.annualPick, next.key)
  assert.equal(retained.versions[base.key]?.summer?.directSolarKWh, '0')
  left.rows.pop()
  left.notices.push({ postcode: west.postcode, key: next.key, reason: 'withdrawn' })
  await install()
  const withdrawn = await read(saved)
  assert.equal(withdrawn.comparison.annualPick, base.key)
  assert.deepEqual(withdrawn.reference, { key: next.key, status: 'held', reasons: ['withdrawn'] })
  assert.equal(withdrawn.filters.retained[0]?.status, 'withdrawn')
}
