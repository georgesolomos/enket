// Check the private worker replay against a separate hourly ledger. No
// engine imports or price extraction from catalogue rows in this reader.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const read = (name) => readFileSync('.enket/p13c/' + name, 'utf8')
function evidence(name, digest) {
  const raw = read(name)
  assert.equal(createHash('sha256').update(raw).digest('hex'), digest)
  return JSON.parse(raw)
}
const ledger = evidence(
  'prices.json',
  '81fee745928cf04c294c54d22cc61c9068347bed6434f9ad4b78171240abe1f4',
)
const ids = evidence('ids.json', '71b8f1a14e04988bfcfe512ed4557796ed61c4cd6f952969099f5973cac352a7')
// Keep the archived worker output and its ID intact. A fresh replay
// uses the same projections, with household-3 in both envelope headers.
// See prices.md for the independent check of the two commitments.
assert.ok(
  process.argv.length === 2 || (process.argv.length === 3 && process.argv[2] === '--current'),
)
const current = process.argv[2] === '--current'
const replay = current ? readFileSync(0, 'utf8') : read('national.ndjson')
const [header, ...networks] = replay
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line))
assert.equal(
  header.snapshot,
  current
    ? 'c5f8392c65cd54e4255ef618382053f734c4e8e565b28141de82bceed8b214bb'
    : '5980c5db9e268912049d8593be04590555d0269dbc98be9cdf5aaf5aea6f5401',
)
const routes = new Set(Object.keys(ids))
assert.equal(routes.size, 2984)

function check(actual, expected, id) {
  if (expected === null) return assert.equal(actual, undefined, id)
  if (typeof expected === 'string') {
    assert.ok(Array.isArray(actual) && actual.includes(expected), id + ' hold')
    return
  }
  // Allow only floating point accumulation and decimal serialisation.
  assert.ok(
    typeof actual === 'string' &&
      actual.trim().length &&
      Math.abs(Number(actual) - expected) < 1e-7,
    id + ' amount',
  )
}
function verify(answer, home) {
  const { picks, ties, close, rows } = answer.choices
  const plans = []
  for (const { id, year, summer, winter, blocked } of rows) {
    const values = ledger[id][home]
    check(year, values[0], id)
    check(summer, values[1], id)
    check(winter, values[2], id)
    if (typeof values[0] === 'number') {
      assert.deepEqual(blocked, [])
      plans.push({ id, values })
    }
  }
  assert.equal(plans.length, answer.annual)
  for (const period of [0, 1, 2]) {
    const sorted = plans.toSorted((a, b) => a.values[period] - b.values[period])
    const [a, b] = sorted
    const tie = !!b && a.values[period] === b.values[period]
    assert.equal(ties[period], tie)
    if (tie)
      assert.ok(sorted.some((p) => p.id === picks[period] && p.values[period] === a.values[period]))
    else assert.equal(picks[period], a?.id ?? null, 'pick')
    if (period === 0) assert.equal(close, b && b.values[0] - a.values[0] < 50)
  }
}

const totals = Array.from({ length: 4 }, () => ({
  visits: 0,
  years: 0,
  pairs: 0,
  retailers: 0,
  close: 0,
  tradeoffs: 0,
  withheld: 0,
}))
// A zero in place of a missing annual price would make a false leader.
assert.throws(() => check('0', 'offer-end', 'expired'), /expired hold/)
const seen = new Set()
let challenged = false
for (const { distributor, results } of networks) {
  for (const { postcode, answers } of results) {
    const route = distributor + '/' + postcode
    assert.ok(routes.delete(route))
    assert.equal(answers.length, 4)
    for (const [home, answer] of answers.entries()) {
      const { picks, rows, close } = answer.choices
      assert.deepEqual(rows.map((r) => r.id).sort(), ids[route], route)
      verify(answer, home)
      for (const r of rows) seen.add(r.id)
      if (!challenged && answer.retailers > 1) {
        const wrong = structuredClone(answer)
        const lead = wrong.choices.rows.find((r) => r.id === picks[0])
        lead.year = String(Number(lead.year) + 51)
        assert.throws(() => verify(wrong, home), /amount/)
        const reversed = structuredClone(answer)
        reversed.choices.picks[0] = rows.find(
          (r) => r.id !== picks[0] && typeof r.year === 'string',
        ).id
        assert.throws(() => verify(reversed, home), /pick/)
        challenged = true
      }
      const t = totals[home]
      t.visits++
      t.years += answer.annual
      t.pairs += Number(answer.annual >= 2)
      t.retailers += Number(answer.retailers >= 2)
      t.close += Number(!!close)
      t.tradeoffs += Number(picks[1] !== picks[2])
      t.withheld += rows.length - answer.annual
    }
  }
}
assert.ok(challenged)
assert.equal(routes.size, 0)
assert.deepEqual(seen, new Set(Object.keys(ledger)))
console.table(totals)
