import { eveningStudy } from '../../src/national/incentives.ts'
// Fixed private sensitivity for the January 5024 review. Never create
// a catalogue or clear a hold. The key binds the exact supply and bytes.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { openingQuery } from '../../site/comparison.ts'
import { decisionDate } from '../../src/calendar.ts'
import { openRegion } from '../../src/national/compare.ts'
import { aud } from '../../src/national/day.ts'
import { recurringCosts } from '../../src/national/recurring.ts'

const root = process.argv[2]
const file = (id) => readFileSync(root + '/objects/' + id, 'utf8')
const { manifest } = JSON.parse(file(readFileSync(root + '-id', 'utf8')))
const network = 'SA Power Networks'
const region = manifest.files.find((f) => f.distributor === network)
const run = await openRegion(manifest, file(region.sha256), true)
const postcode = '5024'
await run.prepare(postcode)
const q = openingQuery({ solar: true, battery: true, postcode }, manifest.generatedAt)
const original = run(q, network).comparison
const key = '872c08c3df120fb1f3387db206f90be8bf4eb871a22171f572dae755aac47afe'
const offer = original.versions[key].facts
assert.equal(offer.planId, 'GLO1231516MRE1@EME')
const at = Date.parse(manifest.generatedAt)
const date = decisionDate(at, original.assumptions.zone)
// Recreate the original direct-only track for the independent study.
assert.equal(offer.reward.hourly, 'under-0.03-local-18-21')
const base = {
  ...offer,
  reward: null,
  schedule: {
    clock: 'LOCAL',
    buy: offer.schedule.buy,
    sell: {
      default: '0.00',
      periods: [{ days: 'daily', from: '16:00', until: '23:00', price: '0.01' }],
    },
  },
}
for (const [percent, inclusiveAUDPerKWh] of [
  [100, '0.10'],
  [50, '0.10'],
  [0, '0.10'],
  [100, null],
]) {
  const result = run({ ...q, rewardPercent: { [key]: percent } }, network).comparison
  const study = recurringCosts(
    { ...base, eveningStudy: eveningStudy(inclusiveAUDPerKWh) },
    result.assumptions,
    date,
    at,
  )
  assert.deepEqual([...study.holds], [])
  if (inclusiveAUDPerKWh) assert.equal(result.versions[key].annualAUD.value, aud(study.annual))
  assert.equal(result.comparison.annualPick, original.comparison.annualPick)
  for (const id of Object.keys(original.versions))
    if (id !== key) assert.deepEqual(result.versions[id].annualAUD, original.versions[id].annualAUD)
  const { summer, winter } = study
  const exports = summer.charges.exports + winter.charges.exports
  const reward = summer.charges.reward + winter.charges.reward
  console.log({
    percent,
    inclusiveAUDPerKWh,
    exportsAUD: aud(exports),
    rewardAUD: aud(reward),
    hypotheticalCostAUD: aud(summer.beforeExports + winter.beforeExports - exports),
  })
}

// At fixed summer use, a larger battery can cover more evenings.
// These counts belong to the 2 January scenario, not a plan guarantee.
assert.equal(date, '2027-01-02')
for (const [usableKWh, winterDailyKWh, expected] of [
  [8, undefined, '365'],
  [8, 25, '304'],
  [8, 30, '273'],
  [32, 25, '365'],
  [32, 30, '335'],
]) {
  const home = { ...q.home, usableKWh, reserveKWh: usableKWh / 10, winterDailyKWh }
  const result = run({ ...q, home }, network).comparison
  const reward = result.versions[key].annualBreakdownAUD.reward
  assert.equal(reward, expected)
  console.log({ usableKWh, winterDailyKWh, reward })
}
