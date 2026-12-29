import assert from 'node:assert/strict'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { createStaticCatalogue } from '../../src/national/snapshot.ts'
import { edition } from '../../test/helpers/edition.ts'
import { inputs, expected } from './reviewed.mjs'
const { networks, generatedAt: at } = inputs
const manual = new Map([
  ['a1-2026-07', ['5.849113', '5.849113', 'solely-residential']],
  ['midday-2026-07', ['6.904594', '4.116196', 'ami-available-and-installed']],
  ['a2-2026-07', ['5.849094', '5.849094', 'single-dwelling']],
  ['standard-2026-07', ['5.059532', '5.059532', 'billing-average-at-most-164-kWh']],
  ['tou-2026-07', ['5.127068', '4.683842', 'class-3a']],
])
const files = edition(await buildRegionalRelease(inputs))

async function exercise(visit) {
  const checked = new Set()
  for (const {
    projection: { rows, distributor },
  } of networks) {
    const { postcode } = rows[0]
    const choice =
      postcode === '6725' ? { distributor, confirmArea: 'Broome town supply' } : distributor
    for (const [solar, battery] of [
      [true, true],
      [true, false],
      [false, true],
      [false, false],
    ]) {
      const q = { home: { postcode, solar, battery }, at }
      const response = await visit(q, choice, true)
      const c = response.result.comparison
      assert.equal(c.comparison.displayKeys.length, rows.length)
      assert.deepEqual(c.comparison.comparableKeys, [])
      if (postcode === '6000' || postcode === '0800') {
        const ids = (keys) => keys.map((k) => c.versions[k].facts.planId)
        const order =
          postcode === '6000'
            ? ['a1-2026-07', 'midday-2026-07']
            : ['standard-2026-07', 'tou-2026-07']
        assert.deepEqual(ids(c.comparison.dailyOrder.unchanged), order)
        assert.deepEqual(ids(c.comparison.dailyOrder.shifted), order.toReversed())
      }
      assert.deepEqual(c.recommendations.suggestedKeys, [])
      for (const source of rows) {
        const key = source.key
        const result = c.versions[key]
        assert.equal(result.facts.planId, source.planId)
        assert.equal(result.annualAUD.status, 'held')
        assert.equal(result.switching, 'inspect-only')
        const pin = await visit(
          { ...q, current: key, starredKeys: [key], shortlistOnly: true },
          choice,
          false,
        )
        assert.equal(pin.result.comparison.reference.status, 'held')
        assert.equal(pin.result.comparison.filters.retained[0].status, 'active')
        checked.add(key)
        if (source.kind === 'shift') {
          const target = expected.find((t) => t.network === distributor)
          const { comparison, holds } = result.shift
          assert.ok(holds.includes(target.hold))
          assert.equal(comparison.signal, target.signal)
          assert.equal(comparison.kWh, '6')
          assert.equal(comparison.noon.from, '12:00')
          assert.equal(comparison.evening.from, '18:00')
          assert.equal(comparison.noonAUD, target.noonAUD ?? null)
          assert.equal(comparison.eveningAUD, target.eveningAUD ?? null)
          assert.equal(result.checks.includes('controlled-load'), target.circuit)
          assert.ok(target.checks.every((term) => result.checks.includes(term)))
        } else if (source.kind === 'strategy') {
          const [unchanged, moved, condition] = manual.get(source.planId)
          assert.equal(result.day.unchangedAUD, unchanged)
          assert.equal(result.day.moveAppliances.purchasesAUD, moved)
          assert.ok(result.checks.includes(condition))
          if (battery) assert.equal(result.day.gridRefill.extraImportsKWh, '0.585')
        } else {
          assert.ok(result.checks.includes('enrolment-disputed'))
          assert.ok(result.annualAUD.reasons.includes('adjusted-imports'))
          if (solar && battery) assert.equal(result.summer.creditAUD, '2.8875')
        }
      }
    }
  }
  assert.equal(checked.size, 12)
}
const local = createStaticCatalogue(async (path) => files.get(path))
await exercise(async (q, choice, refresh) => {
  if (refresh) await local.refresh(q.home.postcode, choice)
  return local.compare(q, choice)
})
console.log(
  'Node matched five reserved revisions, five manual schedules and both disputes for all four homes.',
)
if (process.argv.includes('--browser')) {
  const { browserBundle } = await import('../../test/bundle.ts')
  const { launchTestBrowser } = await import('../../test/chromium.mjs')
  const { staticPage, staticVisits, nationalWorker, closeStaticPage } =
    await import('../../test/static-refresh.mjs')
  const worker = await browserBundle('src/national/worker.ts')
  const browser = await launchTestBrowser()
  try {
    const { page, calls, setOffline } = await staticPage(browser, worker.text, files)
    try {
      const visit = await staticVisits({ page, calls }, files, nationalWorker)
      await exercise(async (q, choice, refresh) => {
        if (refresh) await setOffline(false)
        const r = await visit(q, refresh, choice)
        assert.deepEqual(
          calls.splice(0),
          refresh
            ? ['/v1/latest.json', '/v1/objects/' + r.snapshot, '/v1/objects/' + r.route.sha256]
            : [],
        )
        if (refresh) await setOffline(true)
        return r
      })
      console.log('Chromium matched all twelve revisions including offline edits.')
    } finally {
      await closeStaticPage(page)
    }
  } finally {
    await browser.close()
  }
}
