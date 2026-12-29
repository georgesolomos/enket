// Private source audit. Run after staging the held December join. Never
// send the raw feed to the browser or read validation terms in this pass.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { sample } from './draw.mjs'
import { checkBlocks, page } from '../../src/ingest/source.ts'
import { hash } from '../../src/ingest/store.ts'
import { normalise } from '../../src/offer.ts'
import { compileSchedule } from '../../src/billing/schedule.ts'
import { bill } from '../../src/billing/bill.ts'
import { nationalObjects } from '../../test/static-national.mjs'
import { openRegion } from '../../src/home/regions.ts'

const read = (name) => readFileSync('.enket/p11f/' + name)
const raw = sample.map((p) => read(p.planId + '.json'))
assert.equal(
  hash(Buffer.concat(raw)),
  '4b6af19427a9b764999d22d9c3ee76c5b96fb679406a172caa94eba1fb927c45',
)
const details = raw.map((bytes, i) => {
  const { endpoint, ...listing } = sample[i]
  checkBlocks(bytes, page.shape.data.shape.plans.element.parse(listing))
  const d = JSON.parse(bytes).data
  for (const [k, v] of Object.entries(listing))
    assert.deepEqual(d[k], v, endpoint + ' ' + i + ' ' + k)
  const g = d.geography
  assert.ok(g.includedPostcodes.some((code) => !g.excludedPostcodes?.includes(code)))
  return d
})
const contracts = details.map((d) => d.electricityContract)
assert.equal(contracts.filter((c) => c.controlledLoad).length, 15)
assert.equal(contracts.filter((c) => c.tariffPeriod[0].singleRate).length, 16)
assert.deepEqual(details[13].geography.distributors, ['Jemena'])
assert.match(contracts[13].eligibility[0].information, /United Energy/)
assert.match(contracts[23].eligibility[0].description, /not eligible.*Solar/)
assert.match(contracts[40].eligibility.at(-1).description, /must be connected.*VPP/)
const tier = contracts[22].tariffPeriod[0].timeOfUseRates.at(-1)
assert.equal(tier.period, 'P1D')
assert.deepEqual(tier.rates, [
  { volume: 24, unitPrice: '0.00', measureUnit: 'KWH' },
  { unitPrice: '0.07365', measureUnit: 'KWH' },
])

// One hour with 6,000 Wh at noon or 18:00 on the contract clock.
// Index is zero-based in the frozen draw. Values are six times the inspected
// rate, excluding supply, tax adjustments, separate circuits and benefits.
const clock = 'Confirm the contract clock'
const unit = 'Confirm missing rate unit'
const tierHold = 'Confirm tier order, shared allowance and reset period'
const demand = 'Peak demand can add charges beyond energy rates'
// Missing clocks use a site-local trace, never an assumed billing clock.
// Row 33 uses Broken Hill as a clock scenario, not a service determination.
const choices = [
  [0, 'Sydney', 11, clock],
  [1, 'Sydney', 11, '1.1274', '2.8236'],
  [2, 'Brisbane', 10, clock],
  [3, 'Brisbane', 10, '0.38098908', '2.60649816'],
  [4, 'Melbourne', 11, unit],
  [5, 'Melbourne', 11, unit],
  [6, 'Sydney', 11, unit],
  [7, 'Sydney', 10, '1.269', '2.19'],
  [8, 'Sydney', 11, clock],
  [9, 'Sydney', 11, '0.67350546', '2.54028546'],
  [10, 'Melbourne', 10, unit],
  [11, 'Melbourne', 11, unit],
  [12, 'Melbourne', 11, unit],
  [13, 'Melbourne', 11, unit],
  [14, 'Hobart', 10, unit],
  [15, 'Hobart', 10, '0.9282', '1.9734'],
  [16, 'Sydney', 11, '1.929', '1.929'],
  [17, 'Sydney', 11, '1.0764', '2.7285'],
  [18, 'Melbourne', 11, unit],
  [19, 'Melbourne', 11, unit],
  [20, 'Adelaide', 10.5, clock],
  [21, 'Adelaide', 10.5, '0.92958', '3.0666'],
  [22, 'Brisbane', 10, tierHold],
  [23, 'Brisbane', 10, '0.38202', '2.5749'],
  [24, 'Melbourne', 11, unit],
  [25, 'Melbourne', 11, unit],
  [26, 'Sydney', 11, '1.311204', '3.283452'],
  [27, 'Brisbane', 10, '0.3804', '2.6064'],
  [28, 'Brisbane', 10, tierHold],
  [29, 'Brisbane', 10, '0.377178', '2.580432'],
  [30, 'Sydney', 10, unit],
  [31, 'Brisbane', 10, '0.38094', '2.60646'],
  [32, 'Adelaide', 10.5, '0.9294', '3.0666'],
  [33, 'Broken_Hill', 10.5, '1.215522', '2.973324'],
  [34, 'Melbourne', 11, unit],
  [35, 'Sydney', 11, unit],
  [36, 'Brisbane', 10, demand],
  [37, 'Sydney', 10, '0', '0'],
  [38, 'Melbourne', 11, unit],
  [39, 'Sydney', 11, clock],
  [40, 'Brisbane', 10, clock],
]
assert.deepEqual(
  choices.map((row) => row[0]),
  details.map((_, i) => i),
)
const cases = []
for (const [i, city, offset, noonOrHold, evening] of choices) {
  const { brand, planId, lastUpdated } = sample[i]
  const midnight = Date.UTC(2027, 0, 12) - offset * 3600000
  const range = {
    timeZone: 'Australia/' + city,
    start: new Date(midnight).toISOString(),
    end: new Date(midnight + 86400000).toISOString(),
  }
  const windowEnd = planId.endsWith('VEC') ? 'exclusive' : 'inclusive'
  const terms = { brand, planId, lastUpdated, windowEnd, exportOption: 'disabled' }
  const offer = normalise(details[i])
  const schedule = compileSchedule(offer, range, terms)
  const held = evening === undefined
  for (const hour of [12, 18]) {
    const importWh = Array(24).fill(0)
    importWh[hour] = 6000
    const trace = { intervalMinutes: 60, importWh, exportWh: Array(24).fill(0) }
    const cost = bill(schedule, trace)
    const expected = held ? null : [noonOrHold, evening][hour === 12 ? 0 : 1]
    assert.equal(cost.importAUD, expected, 'Import component at row ' + i)
    if (held)
      assert.ok(
        cost.blockers.some((b) => b.reason === noonOrHold),
        'Hold at row ' + i,
      )
    if (i === 37) assert.equal(cost.totalAUD, null, 'Unknown subscription balance')
    cases.push({ offer: componentOnly(offer), range, terms, trace, expected })
  }
}
console.log('Matched 41 details and 82 general import components or holds.')
if (process.argv.includes('--browser')) await checkComponents(cases)

// Only normalised rate bands, constraints on dates, and engine blockers
// are needed for the import probe. Never pass source text or geography.
function componentOnly({ interpretation, constraints, supply, blockers }) {
  const { brand, planId, lastUpdated, clock, imports } = interpretation
  const { effectiveFrom, effectiveTo } = constraints
  return {
    interpretation: {
      brand,
      planId,
      lastUpdated,
      clock,
      imports: { bands: imports.bands, source: imports.source },
    },
    constraints: { effectiveFrom, effectiveTo },
    benefits: [],
    supply,
    blockers,
  }
}
async function checkComponents(probes) {
  const { browserBundle } = await import('../../test/bundle.ts')
  const { launchTestBrowser } = await import('../../test/chromium.mjs')
  const { staticPage } = await import('../../test/static-refresh.mjs')
  const worker = await browserBundle('test/worker.mjs')
  const browser = await launchTestBrowser()
  try {
    const { page, calls, setOffline } = await staticPage(browser, worker.text, new Map())
    await page.evaluate(() => {
      window.worker = new Worker('/worker.js')
    })
    await setOffline(true)
    const actual = await page.evaluate(
      (contractDays) =>
        new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(Error('Component timeout')), 15000)
          window.worker.onmessage = ({ data }) => {
            clearTimeout(timer)
            resolve(data.components)
          }
          window.worker.onerror = () => reject(Error('Component worker failed'))
          window.worker.postMessage({
            contractDays,
            fixtures: [],
            regionalDays: [],
            windowCases: [],
            blockCases: [],
            dispatchCases: [],
            homeCases: [],
            invalidCases: [],
            middayCases: [],
            pairCases: [],
            solarSharerCases: [],
            diversionCases: [],
            surplusCases: [],
          })
        }),
      probes.map(({ offer, terms, trace, range }) => ({ offer, terms, trace, range })),
    )
    assert.deepEqual(
      actual,
      probes.map((p) => p.expected),
    )
    assert.deepEqual(calls, [])
    console.log('All private import components matched in offline Chromium.')
  } finally {
    await browser.close()
  }
}

// A different question from the billing probe: could a household inspect
// this exact revision anywhere in the joined household catalogue?
const { responses, snapshot } = await nationalObjects(true)
const object = (id) => JSON.parse(responses.get('/v1/objects/' + id))
const { manifest } = object(snapshot)
const found = new Set()
// New worked checks using the separately inspected schedules. Values
// include supply and GST. Require both price and gating conditions.
const manual = new Map([
  ['a1-2026-07', ['5.849113', '5.849113', 'solely-residential']],
  ['midday-2026-07', ['6.904594', '4.116196', 'ami-available-and-installed']],
  ['a2-2026-07', ['5.849094', '5.849094', 'single-dwelling']],
  ['standard-2026-07', ['5.059532', '5.059532', 'billing-average-at-most-164-kWh']],
  ['tou-2026-07', ['5.127068', '4.683842', 'class-3a']],
])
const checked = new Set()
const at = '2026-12-29T04:00:00Z'
for (const file of manifest.files) {
  const compare = await openRegion(manifest, responses.get('/v1/objects/' + file.sha256))
  for (const location of manifest.locations.filter((l) => l.networks.includes(file.distributor))) {
    const home = { postcode: location.postcode, solar: true, battery: true }
    const result = compare({ at, home }, file.distributor).comparison
    for (const { facts, day, checks } of Object.values(result.versions)) {
      if (manual.has(facts.planId)) {
        const [base, moved, condition] = manual.get(facts.planId)
        assert.equal(day.unchangedAUD, base)
        assert.equal(day.moveAppliances.purchasesAUD, moved)
        assert.ok(checks.includes(condition))
        checked.add(facts.planId)
      }
      const index = sample.findIndex(
        (p) =>
          p.endpoint === facts.endpoint &&
          p.planId === facts.planId &&
          p.lastUpdated === facts.lastUpdated,
      )
      if (index >= 0) {
        assert.ok(sample[index].geography.distributors.includes(file.distributor))
        assert.ok(sample[index].geography.includedPostcodes.includes(home.postcode))
        found.add(index)
      }
    }
    if (home.postcode === '5000') {
      const index = read('access.html').toString()
      assert.match(index, /no longer available for new customers[\s\S]+FP11157612MRE1/)
      for (const id of ['FP11199047MRE2', 'FP11199048MRE2']) {
        const capture = read(id + '.json')
        const d = JSON.parse(capture).data
        const data = object(file.sha256)
        const pos = data.pilot.versions.findIndex((v) => v.planId === d.planId)
        assert.equal(data.sources[pos], hash(capture))
        assert.equal(d.type, 'MARKET')
        assert.deepEqual(d.geography.distributors, ['SA Power Networks'])
        assert.equal(d.effectiveFrom, '2026-11-25T00:00:00.000Z')
        assert.equal(d.effectiveTo, '2027-07-31T00:00:00.000Z')
        if (result.recommendations.suggestedKeys.includes(data.pilot.versions[pos].key))
          console.log('Open access defect: disputed revision suggested.')
      }
    }
  }
}
assert.equal(checked.size, manual.size)
console.log('Distinct exact feed matches in held join:', found.size)
