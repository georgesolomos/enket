import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nationalSample } from '../../../src/ingest/national-sample.ts'
import { buildRegionalRelease } from '../../../src/ingest/regional-release.ts'
import { openRegion, resolveRegion } from '../../../src/home/regions.ts'
import { hash } from '../../../src/ingest/store.ts'

const { manifest, files } = await buildRegionalRelease(nationalSample)
const at = manifest.generatedAt
async function open(postcode: string, network?: string) {
  const route = resolveRegion(manifest, postcode, network)
  assert.equal(route.status, 'available')
  const compare = await openRegion(manifest, files[route.distributor]!)
  return (solar: boolean, battery: boolean) => {
    const { comparison } = compare({ at, home: { postcode, solar, battery } }, network)
    assert.equal(comparison.coverage, 'strategy')
    return Object.values(comparison.versions)
  }
}
describe('General usage on a first visit', () => {
  it('Perth favours A1 until a household can move demand or refill at midday', async () => {
    const visit = await open('6000')
    const [a1, saver] = visit(true, true)
    assert.equal(a1?.facts.planId, 'a1-2026-07')
    assert.equal(a1.day?.unchangedAUD, '5.849113')
    assert.equal(saver?.day?.unchangedAUD, '6.904594')
    assert.equal(saver.day.moveAppliances.purchasesAUD, '4.116196')
    assert.equal(saver.day.gridRefill?.purchasesAUD, '4.439849005')
    assert.ok(saver.checks.includes('ami-available-and-installed'))
    assert.equal(saver.gridPermission, 'unknown')
    assert.equal(saver.annualAUD.status, 'held')
    assert.equal(visit(false, false)[1]?.day?.gridRefill, null)
  })
  it('Broome has no off-peak discount and spare solar has an unknown opportunity cost', async () => {
    assert.deepEqual(resolveRegion(manifest, '6725'), {
      status: 'choose-network',
      networks: ['Horizon Power'],
      confirmArea: 'Broome town supply',
    })
    const visit = await open('6725', 'Horizon Power')
    const [a2] = visit(true, true)
    assert.equal(a2?.day?.unchangedAUD, '5.849094')
    assert.equal(a2.day.gridRefill?.purchasesAUD, '6.043677285')
    assert.equal(a2.day.spareSolar?.purchasesAUD, '4.047951285')
    assert.equal(a2.day.spareSolar.forgoneCreditAUD, null)
    assert.equal(visit(false, true)[0]?.day?.spareSolar, null)
  })
  it('Darwin requires class 3a and an election before relying on cheaper daytime usage', async () => {
    const visit = await open('0800')
    const [standard, tou] = visit(false, true)
    assert.equal(standard?.day?.unchangedAUD, '5.059532')
    assert.equal(tou?.day?.unchangedAUD, '5.127068')
    assert.equal(tou.day.gridRefill?.purchasesAUD, '4.878158525')
    assert.equal(visit(true, false)[1]?.day?.moveAppliances.purchasesAUD, '4.683842')
    assert.ok(tou.checks.includes('class-3a'))
    assert.ok(tou.checks.includes('opt-in'))
    assert.ok(standard.checks.includes('billing-average-at-most-164-kWh'))
    assert.equal(tou.eligibility, 'needs-confirmation')
  })
  for (const [postcode, network, id] of [
    ['2600', 'Evoenergy', 'ACT1034264SRE4@EME'],
    ['2250', 'Endeavour', 'COV757663SRE4@EME'],
    ['2537', 'Essential Energy Standard', 'ACT64329SRE13@EME'],
    ['4870', 'Ergon', 'ERG1201962RRE1@EME'],
    ['7000', 'TasNetworks', 'SOL1140176SRE1@EME'],
    ['3000', 'Citipower', 'COV763328SR@VEC'],
    ['3046', 'Jemena', 'COV763330SR@VEC'],
    ['3220', 'Powercor', 'COV763333SR@VEC'],
    ['3199', 'United Energy', 'COV763334SR@VEC'],
  ] as const)
    it(network + ' shows no timing discount and holds unsupported dollars', async () => {
      const visit = await open(postcode, network)
      const [row] = visit(true, true)
      assert.equal(row?.facts.planId, id)
      assert.equal(row.timing, 'no-time-discount')
      assert.equal(row.day?.gridRefill?.extraImportsKWh, '0.585')
      assert.equal(row.day.gridRefill.purchasesAUD, null)
      assert.equal(row.day.spareSolar?.deliveredKWh, '5.415')
      assert.equal(visit(true, false)[0]?.day?.spareSolar, null)
    })
})
describe('Separate service areas', () => {
  it('preserves competing labels and withholds routes for remote and island supply', () => {
    assert.equal(resolveRegion(manifest, '2250').status, 'choose-network')
    assert.equal(resolveRegion(manifest, '2537').status, 'choose-network')
    assert.equal(
      resolveRegion(manifest, '2537', 'Essential Energy Far West').status,
      'no-reviewed-plans',
    )
    assert.equal(resolveRegion(manifest, '6725', 'Western Power').status, 'unsupported')
    for (const code of ['0886', '0880', '7256', '0872', '9999'])
      assert.equal(resolveRegion(manifest, code).status, 'unsupported')
  })
  it('rejects a suppressed town boundary even when the file and price commitment match', async () => {
    const next = structuredClone(manifest)
    delete next.locations.find((l) => l.postcode === '6725')!.confirmArea
    await assert.rejects(openRegion(next, files['Horizon Power']!), /town supply/)
  })
  it('keeps the exact reference through an older release and rejects a rehashed price substitution', async () => {
    const raw = files['Western Power']!
    const compare = await openRegion(manifest, raw)
    const home = { postcode: '6000', solar: true, battery: true }
    const query = {
      home,
      at: manifest.reviewAfter,
      lookup: { endpoint: 'synergy', planId: 'a1-2026-07' },
    }
    const result = compare(query)
    const current = result.comparison.lookup?.[0]
    assert.ok(current)
    assert.equal(result.freshness.stale, false)
    assert.equal(result.sources[current]?.observedAt, '2026-12-29T03:20:31Z')
    const revised = JSON.parse(raw)
    revised.strategies[0].rates.dailyAUD = '0.1'
    const changed = JSON.stringify(revised)
    const next = structuredClone(manifest)
    next.files.find((f) => f.distributor === 'Western Power')!.sha256 = hash(changed)
    await assert.rejects(openRegion(next, changed), /Unreviewed/)
    assert.deepEqual(compare({ ...query, current }).comparison.reference, {
      key: current,
      status: 'held',
      reasons: ['strategy-example'],
    })
    assert.throws(() => compare({ home: { ...home, postcode: '6725' }, at }), /matching network/)
  })
})
