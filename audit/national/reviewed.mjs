import assert from 'node:assert/strict'
import { validation } from './draw.mjs'
import { readFileSync } from 'node:fs'
import { hash } from '../../src/ingest/store.ts'
import { detailRequest } from '../../src/ingest/source.ts'
import { canonical } from '../../src/canonical.ts'
import { strategies, capturedAt } from '../../src/ingest/national-reviews.ts'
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
export const expected = JSON.parse(targets)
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
export const inputs = { generatedAt: at, reviewAfter: '2027-01-05T00:00:00Z', locations, networks }
assert.equal(
  hash(canonical(inputs)),
  '0b68406beff960cfca1a678ab687a68b7ea7fce4ba5a73f27697e2182abd262c',
)
