// Private inventory replay. Count exact labels, including neighbours without a file.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkLocations } from '../discovery/current.mjs'
import { catalogue } from '../discovery/catalogue.mjs'
import { inputs } from './reviewed.mjs'
import { stageEdition, openEdition, editionChanges } from '../../src/ingest/edition.ts'
import { recheck } from '../../src/ingest/update.ts'
import { read, hash, canonical } from '../../src/ingest/store.ts'
import { openRegion } from '../../src/national/compare.ts'

const attribution = [
  'Energy Made Easy via AER, Commonwealth of Australia and retailers. Selected and adapted by Enket. No endorsement.',
  'Victorian Energy Compare via AER, State of Victoria and retailers. Selected and adapted by Enket.',
  'Synergy and WA Government July 2026 prices. Horizon Power town supply.',
  'Revised NT electricity pricing order 2026–27 and Jacana Energy. Localities checked with Australia Post.',
]
const full = { ...inputs, generatedAt: '2026-12-29T06:05:00Z', attribution }
const initial = {
  ...inputs,
  attribution,
  networks: inputs.networks.filter((n) => n.projection.distributor !== 'SA Power Networks'),
}
const manual = new Map([
  ['Western Power', 3],
  ['Horizon Power', 2],
  ['Power and Water', 3],
])
checkLocations(inputs.locations.filter((l) => !manual.has(l.networks[0])))
const { offers } = catalogue()
const at = Date.parse(inputs.generatedAt)
const current = offers.filter(
  (o) => Date.parse(o.effectiveFrom) <= at && (!o.effectiveTo || at < Date.parse(o.effectiveTo)),
)
assert.equal(current.length, 10845)
const labels = new Set([...current.flatMap((o) => o.geography.distributors), ...manual.keys()])
assert.equal(labels.size, 18)

function dimensions(name, rows) {
  const mapped = inputs.locations.filter((l) => l.networks.includes(name)).length
  const frame = manual.get(name)
  if (frame) return [mapped, 1, rows.length, frame]
  const includes = (o) => o.geography.distributors.includes(name)
  const active = current.filter(includes)
  const codes = new Set(
    active.flatMap(({ geography: g }) =>
      g.includedPostcodes.filter((c) => !g.excludedPostcodes?.includes(c)),
    ),
  )
  for (const r of rows) {
    const found = active.filter(
      (o) => o.endpoint === r.endpoint && o.planId === r.planId && o.lastUpdated === r.lastUpdated,
    )
    assert.equal(found.length, 1)
  }
  return [mapped, codes.size, active.length, offers.filter(includes).length]
}

async function report(root, edition) {
  const totals = [0, 0, 0, 0]
  for (const name of labels) {
    const file = edition.manifest.files.find((f) => f.distributor === name)
    let rows = []
    if (file) {
      const { sites, rows: scoped } = edition.networks.find((p) => p.distributor === name)
      // One reviewed site per file in this selection. Stop if that population changes.
      assert.equal(sites.length, 1)
      const compare = await openRegion(edition.manifest, read(root, file.sha256).toString())
      const home = { postcode: sites[0].postcode, solar: true, battery: true }
      const result = compare({ home, at: edition.manifest.generatedAt }, name)
      rows = Object.values(result.comparison.versions)
      assert.equal(rows.length, scoped.length)
      assert.equal(
        new Set(
          rows.map((r) => JSON.stringify([r.facts.endpoint, r.facts.planId, r.facts.lastUpdated])),
        ).size,
        rows.length,
      )
      assert.deepEqual(result.comparison.recommendations.suggestedKeys, [])
    }
    const measures = [
      rows.length,
      rows.filter(
        (r) => r.shift?.comparison || r.day?.moveAppliances || r.summer?.creditAUD != null,
      ).length,
      rows.filter(
        (r) =>
          r.summer?.netAUD?.status === 'indicative' && r.winter?.netAUD?.status === 'indicative',
      ).length,
      rows.filter((r) => r.annualAUD.status === 'indicative').length,
    ]
    measures.forEach((n, i) => (totals[i] += n))
    console.log(
      name,
      ...dimensions(
        name,
        rows.map((r) => r.facts),
      ),
      ...measures,
    )
  }
  assert.deepEqual(totals, [12, 12, 0, 0])
}

// Independently check that changing only the transport and rules header
// recovers the frozen study. No historical reader or approval enters the app.
function historicalId(root, id) {
  const header = { schema: 'regional-6', rulesId: 'household-1' }
  const snapshot = JSON.parse(read(root, id).toString())
  Object.assign(snapshot.manifest, header)
  for (const file of snapshot.manifest.files) {
    const body = JSON.parse(read(root, file.sha256).toString())
    file.sha256 = hash(canonical({ ...body, ...header }))
  }
  return hash(canonical(snapshot))
}

const root = mkdtempSync(join(tmpdir(), 'enket-review-'))
try {
  const ids = []
  for (const data of [initial, full]) {
    const id = await stageEdition(root, data)
    const copy = join(root, 'repeat')
    assert.equal(await stageEdition(copy, data), id)
    assert.deepEqual(await openEdition(copy, id), await openEdition(root, id))
    ids.push(id)
  }
  assert.deepEqual(
    ids.map((id) => historicalId(root, id)),
    [
      '5da4f3e1c42449b519147d244cd88a3213e01e4e6484646b9d4827190c1199bd',
      'fd3c5120191359136d37f9b7ff990a3617f156d48de4728459632e70d8313816',
    ],
  )
  const first = await openEdition(root, ids[0])
  const second = await openEdition(root, ids[1])
  const changes = editionChanges(first, second)
  assert.equal(changes.revisions.length, 2)
  assert.ok(changes.revisions.every((r) => !r.from && r.to.enrolment === 'disputed'))
  assert.deepEqual(changes.locations, [])
  assert.deepEqual(changes.notices, [])
  assert.deepEqual(recheck(first), recheck(second))
  // The Darwin rates end at midnight local time on 1 July.
  assert.deepEqual(recheck(second), { failed: false, firstOfferEnd: '2027-06-30T14:30:00.000Z' })
  console.log(ids, recheck(second))
  await report(root, second)
} finally {
  rmSync(root, { recursive: true, force: true })
}
