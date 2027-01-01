import assert from 'node:assert/strict'
import type { openRegion } from '../../src/national/compare.ts'
import { hash } from '../../src/ingest/store.ts'
import { keyInput, sharedAreas, type Listing, type Projection } from '../../src/national/regions.ts'
import type { Revision } from '../../src/national/terms.ts'
import type { Detail } from '../../src/ingest/source.ts'
import { missingUnit } from '../../src/interpret/bands.ts'
import { classify, homes, queueFor } from './classify.ts'

type Run = Awaited<ReturnType<typeof openRegion>>
type Model = ReturnType<Run>['comparison']
type Source = Pick<Revision, 'endpoint' | 'planId' | 'lastUpdated' | 'sha256'> & {
  networks: string[]
  codes: string[]
}

const identity = (r: Source | Revision | Listing) =>
  JSON.stringify([r.endpoint, r.planId, r.lastUpdated, r.sha256])

// Triage only. A published purchase track cannot establish a complete bill.
export function reviewQueue(detail: Detail) {
  const result = classify(detail)
  const queue = queueFor(result)
  const imports = result.offer.blockers.filter((b) => b.affects === 'imports')
  const singleMissingUnit =
    queue === 'unit' &&
    result.shape === 'single' &&
    result.offer.interpretation.imports.basis === 'published' &&
    imports.length > 0 &&
    imports.every((b) => b.reason === missingUnit)
  return { queue, singleMissingUnit, flags: result.flags }
}

type Outcome = { status: 'comparable' } | { status: 'excluded' | 'unresolved'; reasons: string[] }

function annual(model: Model, key: string): Outcome {
  const v = model.versions[key]
  assert.ok(v, 'Missing reviewed revision')
  if (model.comparison.comparableKeys.includes(key)) return { status: 'comparable' }
  const holds = v.annualAUD.status === 'held' ? v.annualAUD.reasons : []
  const reasons = [...new Set([...v.blocks, ...holds])]
  assert.ok(reasons.length, 'Unexplained omission from annual comparison')
  if (v.exclusions.length || v.blocks.includes('closed')) return { status: 'excluded', reasons }
  return { status: 'unresolved', reasons }
}

// With no filters, stars, or pin, annual membership depends on the local
// assumptions and reviewed terms. Keys may change tie order. Never reuse
// leaders, price differences, or listing membership across postcodes.
function reviewedOutcomes(p: Projection, run: Run, at: string) {
  const areas = sharedAreas(p)
  const signatures = new Map(
    p.rows.map(({ key, postcode, ...terms }) => [key, JSON.stringify(terms)]),
  )
  const rows = new Map<string, Revision[]>()
  for (const row of p.rows)
    for (const code of [row.postcode, ...(areas.get(row.key) ?? [])]) {
      const local = rows.get(code) ?? []
      local.push(row)
      rows.set(code, local)
    }
  const cache = new Map<string, Outcome[][]>()
  const reviewed = new Map<string, { postcode: string; homes: Outcome[] }[]>()
  for (const { postcode, ...site } of p.sites) {
    const local = rows.get(postcode)
    if (!local) continue
    const signature = JSON.stringify([
      site,
      local.map((r) => (p.shared ? r.key : signatures.get(r.key))),
    ])
    let answers = cache.get(signature)
    if (!answers) {
      const models = homes.map(
        (home) => run({ at, home: { postcode, ...home } }, p.distributor).comparison,
      )
      answers = local.map((r) => models.map((m) => annual(m, hash(keyInput(r, postcode)))))
      cache.set(signature, answers)
    }
    for (const [i, r] of local.entries()) {
      if (r.offerType === 'manual') continue
      const id = identity(r)
      const records = reviewed.get(id) ?? []
      records.push({ postcode, homes: answers[i]! })
      reviewed.set(id, records)
    }
  }
  return reviewed
}

// Input is an opened, verified region from the same instant as the inventory.
// Check every postcode even where a revision already has a price elsewhere.
export function reconcileNetwork(sources: Source[], p: Projection, run: Run, at: string) {
  const reviewed = reviewedOutcomes(p, run, at)
  const listings = new Map<string, string[]>()
  for (const group of p.listings ?? []) {
    for (const offer of group.offers) {
      assert.ok(Date.parse(offer.effectiveFrom) <= Date.parse(at))
      assert.ok(!offer.effectiveTo || Date.parse(at) < Date.parse(offer.effectiveTo))
      listings.set(identity(offer), group.postcodes)
    }
  }
  const results = sources
    .filter((s) => s.networks.includes(p.distributor))
    .map((source) => {
      const id = identity(source)
      const rows = reviewed.get(id) ?? []
      const listed = listings.get(id) ?? []
      const remaining = new Set(source.codes)
      for (const { postcode } of rows) assert.ok(remaining.delete(postcode), 'Unexpected review')
      for (const postcode of listed) assert.ok(remaining.delete(postcode), 'Unexpected listing')
      assert.equal(remaining.size, 0, 'Missing supply for ' + id)
      reviewed.delete(id)
      listings.delete(id)
      return { source, listed, rows }
    })
  assert.equal(reviewed.size + listings.size, 0, 'Unknown feed revision')
  return results
}

type Entry = {
  endpoint: string
  type: string
  supplies: { listed: string[]; rows: { homes: Outcome[] }[] }[]
}

// Count a revision only once nationally even when it appears on many networks.
// Count every missing postcode separately, including those on a priced revision.
export function annualTotals(ledger: Entry[], index: number) {
  const endpoints = new Set<string>()
  const classes = new Map<string, number>()
  const matches = { comparable: 0, excluded: 0, unresolved: 0, listed: 0 }
  for (const entry of ledger) {
    let priced = false
    for (const { listed, rows } of entry.supplies) {
      matches.listed += listed.length
      for (const row of rows) {
        const { status } = row.homes[index]!
        matches[status]++
        if (status === 'comparable') priced = true
      }
    }
    if (!priced) continue
    endpoints.add(entry.endpoint)
    classes.set(entry.type, (classes.get(entry.type) ?? 0) + 1)
  }
  return { matches, endpoints: endpoints.size, revisionsByClass: Object.fromEntries(classes) }
}
