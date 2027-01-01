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
      assert.equal(c.comparison.leadingPair.status, 'held')
      assert.equal(c.comparison.selectedPair.status, 'held')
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
          const [period] = result.timeline
          assert.equal(period.date, '2027-01-12')
          assert.ok(period.gaps.includes(target.hold))
          assert.deepEqual(
            period.bands.map((b) => [b.from, b.until, b.priceAUDPerKWh]),
            [
              ['12:00', '13:00', target.noonAUD == null ? null : target.noon],
              ['18:00', '19:00', target.eveningAUD == null ? null : target.evening],
            ],
          )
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
          const bands = result.timeline[0].bands
          assert.deepEqual(
            bands.filter((b) => b.basis === 'component').map((b) => [b.from, b.until, b.kWh]),
            [
              ['09:00', '15:00', '2'],
              ['15:00', '21:00', '8'],
              ['21:00', '09:00', '4'],
            ],
          )
          assert.equal(
            bands.some((b) => b.action === 'grid-refill' && b.basis === 'alternative'),
            battery,
          )
          assert.equal(result.day.unchangedAUD, unchanged)
          assert.equal(result.day.moveAppliances.purchasesAUD, moved)
          assert.ok(result.checks.includes(condition))
          if (battery) assert.equal(result.day.gridRefill.extraImportsKWh, '0.585')
        } else {
          assert.ok(result.checks.includes('enrolment-disputed'))
          assert.ok(result.annualAUD.reasons.includes('adjusted-imports'))
          if (solar && battery) {
            assert.equal(result.summer.creditAUD, '2.688')
            const summer = result.timeline.find((p) => p.period === 'summer')
            assert.ok(summer.gaps.includes('adjusted-imports'))
            const sale = summer.bands.find((b) => b.action === 'stored-sale')
            assert.deepEqual([sale.from, sale.until, sale.kWh], ['18:00', '21:00', '7.68'])
            assert.equal(result.storedExportPermission, 'unknown')
          }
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
  const { browserBundle } = await import('../../test/helpers/bundle.ts')
  const { launchTestBrowser } = await import('../../test/helpers/chromium.ts')
  const { staticPage, staticVisits, nationalWorker, closeStaticPage } =
    await import('../../test/worker/static-refresh.mjs')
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
