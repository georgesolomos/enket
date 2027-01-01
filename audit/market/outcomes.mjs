// Run one network at a time. Only equivalent local terms and assumptions
// share an outcome. The private ledger never substitutes a rate for a rank.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { openRegion } from '../../src/national/compare.ts'
import { sharedAreas, keyInput } from '../../src/national/regions.ts'
import { hash, canonical } from '../../src/ingest/store.ts'
import { homes } from './classify.ts'

function result(model, key, ranked) {
  const v = model.versions[key]
  assert.ok(v)
  const money = v.annualAUD
  if (ranked.has(key)) {
    assert.equal(money.status, 'indicative')
    return { status: 'annual', value: money.value }
  }
  const reasons = [...new Set([...v.blocks, ...(money.reasons ?? [])])]
  assert.ok(reasons.length)
  if (v.exclusions.length || v.blocks.includes('closed')) return { status: 'excluded', reasons }
  const days = [v.summer, v.winter]
  const component =
    days.some((d) => d && (d.purchasesAUD !== null || d.netAUD.status === 'indicative')) ||
    v.shift?.comparison ||
    v.day
  return { status: component ? 'partial' : 'gap', reasons }
}
export async function outcomes(p, run, at) {
  const areas = sharedAreas(p)
  const index = new Map()
  for (const r of p.rows)
    for (const code of [r.postcode, ...(areas.get(r.key) ?? [])]) {
      const group = index.get(code) ?? []
      group.push(r)
      index.set(code, group)
    }
  const groups = new Map()
  for (const { postcode, ...site } of p.sites) {
    const local = index.get(postcode) ?? []
    const signature = canonical([site, local.map((r) => r.key)])
    const group = groups.get(signature) ?? { codes: [], local }
    group.codes.push(postcode)
    groups.set(signature, group)
  }
  const records = []
  const { distributor } = p
  for (const { codes, local } of groups.values()) {
    const postcode = codes[0]
    await run.prepare?.(postcode)
    const answers = homes.map((home) => {
      const m = run({ at, home: { ...home, postcode } }, distributor).comparison
      assert.equal(Object.keys(m.versions).length, local.length)
      const ranked = new Set(m.comparison.comparableKeys)
      return local.map((r) => result(m, hash(keyInput(r, postcode)), ranked))
    })
    for (const [i, r] of local.entries()) {
      const { endpoint, planId, lastUpdated, sha256, offerType } = r
      records.push({
        distributor,
        endpoint,
        planId,
        lastUpdated,
        sha256,
        offerType,
        codes,
        homes: answers.map((x) => x[i]),
      })
    }
  }
  return records
}
if (import.meta.main) {
  const [root, id, number] = process.argv.slice(2)
  const read = (key) => {
    const raw = readFileSync(root + '/objects/' + key, 'utf8')
    assert.equal(hash(raw), key)
    return raw
  }
  const { manifest } = JSON.parse(read(id))
  const f = manifest.files[Number(number)]
  const raw = read(f.sha256)
  const run = await openRegion(manifest, raw, true)
  const p = JSON.parse(raw).projection
  const records = await outcomes(p, run, manifest.generatedAt)
  console.log(
    JSON.stringify({
      id,
      at: manifest.generatedAt,
      distributor: f.distributor,
      count: records.length,
    }),
  )
  for (const r of records) console.log(JSON.stringify(r))
}
