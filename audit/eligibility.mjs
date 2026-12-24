// Replay original details including the prose omitted from the portable fixtures.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { detail } from '../src/ingest/source.ts'
import { normalise } from '../src/offer.ts'
import { assessEligibility } from '../src/eligibility.ts'
import { root } from './discovery/catalogue.mjs'
import home from '../examples/home.json' with { type: 'json' }
import cases from './sample.json' with { type: 'json' }
import { hash } from '../src/ingest/store.ts'

const at = '2026-12-24T06:00:00Z'
const parse = (raw) => normalise(detail.parse(JSON.parse(raw).data))
function evaluate(offer) {
  const { plan, planId } = assessEligibility(offer, home, at)
  const reasons = plan.reasons.filter((x) => x.status !== 'eligible')
  const blocked = [...new Set(offer.blockers.map((x) => x.affects))]
  return { planId, status: plan.status, reasons, blocked }
}

const examples = cases.map((p) => {
  const raw = readFileSync('audit/raw/' + p.planId.split('@')[0] + '.json')
  assert.equal(hash(raw), p.sha256)
  const result = evaluate(parse(raw))
  assert.equal(result.planId, p.planId)
  assert.equal(result.status, 'needs-confirmation')
  assert.ok(result.reasons.length && result.blocked.length)
  return result
})
const type4 = { ...home, site: { ...home.site, meterType: 'Type 4', smartMeter: true } }
const counts = { example: {}, hypotheticalType4: {} }
const files = readdirSync(root).filter((n) => n.includes('%40') && n.endsWith('.json'))
assert.ok(files.length, 'P1a discovery details required')
for (const name of files) {
  const offer = parse(readFileSync(root + '/' + name))
  for (const [key, profile] of Object.entries({ example: home, hypotheticalType4: type4 })) {
    const { plan } = assessEligibility(offer, profile, at)
    const bucket = counts[key]
    bucket[plan.status] = (bucket[plan.status] ?? 0) + 1
  }
}
console.log(JSON.stringify({ at, details: files.length, counts, examples }, null, 2))
