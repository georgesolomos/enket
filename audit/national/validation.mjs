import assert from 'node:assert/strict'
import { validation } from './draw.mjs'
import { readFileSync } from 'node:fs'
import { hash } from '../../src/ingest/store.ts'
import { detailRequest } from '../../src/ingest/source.ts'
import { canonical } from '../../src/canonical.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { createStaticCatalogue } from '../../src/national/snapshot.ts'
import { strategies, capturedAt } from '../../src/ingest/national-reviews.ts'
import { edition } from '../../test/helpers/edition.ts'
const read = (f) => readFileSync('.enket/p11f/' + f)
const manifest = read('validation.json')
assert.equal(hash(manifest), 'a4f23f654247a29eea2c021e30a9a53515ccff92daf75405e2924ee092ad8fe4')
const details = JSON.parse(manifest).map((row, i) => {
  const { endpoint, ...listing } = validation[i]
  assert.equal(row.planId, listing.planId)
  assert.equal(row.lastUpdated, listing.lastUpdated)
  assert.equal(row.endpoint, endpoint)
  assert.equal(row.url, detailRequest(endpoint, row.planId).url)
  const raw = read(row.file)
  assert.equal(hash(raw), row.sha256)
  const d = JSON.parse(raw).data
  for (const [key, value] of Object.entries(listing)) assert.deepEqual(d[key], value)
  return d
})
assert.equal(details.length, 5)

const targets = readFileSync('.enket/p11g/targets.json')
assert.equal(hash(targets), '2ac7c2668857c4f7bc10a50d01b2b19ff087fadbd5a2b989736faa6c184ea278')
const expected = JSON.parse(targets)
const at = '2026-12-29T06:00:00Z'
const expiresAt = '2027-02-01T00:00:00Z'
const locations = []
const networks = []
const conditions = {
  requires: [],
  vpp: 'not-indicated',
  retailerControl: 'not-indicated',
  failed: false,
  enrolment: 'conditional',
  controlledLoad: false,
}
function add(rows, city, neighbours = [], confirmArea, solarYield = null) {
  const { postcode, distributor } = rows[0]
  const sites = [
    { postcode, zone: 'Australia/' + city, solarYield, ...(confirmArea && { confirmArea }) },
  ]
  locations.push({
    postcode,
    networks: [distributor, ...neighbours],
    ...(confirmArea && { confirmArea }),
  })
  const projection = { distributor, sites, rows, notices: [] }
  networks.push({ projection, termsSha256: hash(canonical(projection)) })
}
function feed(d, postcode, endpoint, sha256, observedAt) {
  const [distributor] = d.geography.distributors
  assert.ok(
    d.geography.includedPostcodes.includes(postcode) &&
      !d.geography.excludedPostcodes?.includes(postcode),
  )
  const scope = { endpoint, planId: d.planId, lastUpdated: d.lastUpdated, postcode, distributor }
  return {
    ...conditions,
    ...scope,
    sha256,
    key: hash(canonical([scope, sha256])),
    name: d.displayName,
    offerType: d.type,
    clock: d.electricityContract.timeZone,
    effectiveFrom: d.effectiveFrom,
    effectiveTo: d.effectiveTo ?? null,
    observedAt,
    reviewedAt: at,
    expiresAt,
  }
}

// Only inspected Tuesday general-use hours. No extrapolation to another rate or day.
function atHour(period, hour) {
  if (period.singleRate) return period.singleRate.rates[0]
  const bands = period.timeOfUseRates.filter((b) =>
    b.timeOfUse.some((w) => w.days.includes('TUE') && w.startTime <= hour && hour < w.endTime),
  )
  assert.equal(bands.length, 1)
  const rates = bands[0].rates
  assert.ok(
    rates.every(
      (r) => r.unitPrice === rates[0].unitPrice && r.measureUnit === rates[0].measureUnit,
    ),
  )
  return rates[0]
}
const areas = [
  ['Melbourne', ['Citipower']],
  ['Brisbane', []],
  ['Sydney', ['Ausgrid']],
  ['Melbourne', ['Citipower']],
  ['Melbourne', ['Citipower']],
]
for (const [i, d] of details.entries()) {
  const target = expected[i]
  const m = JSON.parse(manifest)[i]
  const row = feed(d, target.postcode, m.endpoint, m.sha256, m.captured)
  assert.equal(row.distributor, target.network)
  assert.equal(row.offerType, target.class)
  assert.equal(row.clock, target.clock)
  const c = d.electricityContract
  assert.equal(!!c.controlledLoad, target.circuit)
  assert.equal(c.tariffPeriod.length, 1)
  const period = c.tariffPeriod[0]
  const noon = atHour(period, '12:00'),
    evening = atHour(period, '18:00')
  assert.equal(noon.unitPrice, target.noon)
  assert.equal(evening.unitPrice, target.evening)
  assert.equal(noon.measureUnit, evening.measureUnit)
  const [city, neighbours] = areas[i]
  add(
    [
      {
        ...row,
        kind: 'shift',
        date: '2027-01-12',
        checks: target.checks,
        controlledLoad: !!c.controlledLoad,
        noon: noon.unitPrice,
        evening: evening.unitPrice,
        unit: noon.measureUnit ?? 'missing',
        demandCharge: !!period.demandCharges,
      },
    ],
    city,
    neighbours,
  )
}

const manual = new Map([
  ['a1-2026-07', ['5.849113', '5.849113', 'solely-residential']],
  ['midday-2026-07', ['6.904594', '4.116196', 'ami-available-and-installed']],
  ['a2-2026-07', ['5.849094', '5.849094', 'single-dwelling']],
  ['standard-2026-07', ['5.059532', '5.059532', 'billing-average-at-most-164-kWh']],
  ['tou-2026-07', ['5.127068', '4.683842', 'class-3a']],
])
for (const group of strategies) {
  if (!group.rows.every((r) => r.source === 'manual')) continue
  assert.equal(hash(canonical(group.rows)), group.strategySha256)
  const rows = group.rows.map(({ source, zone, schedule, ...r }) => {
    const checks = ['network-tariff', 'meter-configuration', 'battery-access', 'export-agreement']
    if (zone === 'Australia/Darwin')
      checks.push('domestic-low-voltage', 'no-prepayment', 'billing-average-at-most-164-kWh')
    else checks.push('solely-residential', 'single-dwelling', 'buyback-scheme')
    if (schedule === 'domestic-tou')
      checks.push('class-3a', 'opt-in', 'smart-meter', 'upgrade-fees')
    if (schedule === 'midday-saver')
      checks.push('ami-available-and-installed', 'opt-in', 'upgrade-fees')
    return {
      ...conditions,
      ...r,
      kind: 'strategy',
      clock: 'LOCAL',
      lastUpdated: null,
      offerType: 'manual',
      observedAt: capturedAt[r.planId],
      checks,
      timing: schedule === 'flat' ? 'no-time-discount' : 'time-of-use',
    }
  })
  add(
    rows,
    group.rows[0].zone.split('/')[1],
    [],
    rows[0].postcode === '6725' ? 'Broome town supply' : undefined,
  )
}
const disputed = ['FP11199047MRE2', 'FP11199048MRE2'].map((id, i) => {
  const raw = read(id + '.json')
  assert.equal(
    hash(raw),
    [
      '031a19ab161904f1f62708ad12d153ccc88f065009c71cd173b585b9e1a154d1',
      'a6b262da32d8c0e02aadc67a05d097471a055160aea800b67c7c67861b2db830',
    ][i],
  )
  const d = JSON.parse(raw).data
  const row = feed(d, '5000', 'flow-power', hash(raw), '2026-12-29T05:47:33.815Z')
  assert.equal(row.offerType, 'MARKET')
  assert.equal(row.distributor, 'SA Power Networks')
  const [first, tail, outside] = d.electricityContract.solarFeedInTariff.map(
    (t) => t.timeVaryingTariffs[0].rates[0],
  )
  return {
    ...row,
    enrolment: 'disputed',
    requires: ['solar', 'battery'],
    kind: 'recurring',
    checks: [
      'smart-meter',
      'direct-debit',
      'stored-solar-rights',
      'market-adjustment',
      'sale-subwindow-18-21',
    ],
    supplyAUD: null,
    purchaseGST: 'add-10-percent',
    imports: null,
    importHold: 'adjusted-imports',
    directAUDPerKWh: outside.unitPrice,
    creditDates: 'revision',
    sale: {
      from: '18:00',
      until: '21:00',
      firstKWh: first.volume,
      first: first.unitPrice,
      tail: tail.unitPrice,
    },
    reward: null,
    payment: null,
  }
})
assert.match(
  read('access.html').toString(),
  /no longer available for new customers[\s\S]+FP11157612MRE1/,
)
add(
  disputed,
  'Adelaide',
  [],
  undefined,
  [6.31, 5.8, 4.66, 3.37, 2.4, 1.95, 2.15, 2.85, 3.93, 4.95, 5.69, 6.41],
)
const inputs = { generatedAt: at, reviewAfter: '2027-01-05T00:00:00Z', locations, networks }
assert.equal(
  hash(canonical(inputs)),
  '0b68406beff960cfca1a678ab687a68b7ea7fce4ba5a73f27697e2182abd262c',
)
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
  const { staticPage, staticVisits } = await import('../../test/static-refresh.mjs')
  const worker = await browserBundle('src/national/worker.ts')
  const browser = await launchTestBrowser()
  try {
    const { page, calls, setOffline } = await staticPage(browser, worker.text, files)
    const visit = await staticVisits(page, files, createStaticCatalogue)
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
    await browser.close()
  }
}
