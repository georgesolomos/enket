import assert from 'node:assert/strict'
import { it } from 'node:test'
import { missingFeedIn, seasonalTimer, timer } from '../../test/fixtures/national.ts'
import { listedStart, revision } from './terms.ts'

it('requires the reviewed seasonal listing even when one fixed start would match today', () => {
  const r = seasonalTimer()
  assert.deepEqual(revision.parse(r), r)
  assert.equal(listedStart(r, '2027-04-30'), '10:00')
  assert.equal(listedStart(r, '2027-05-01'), '11:00')
  assert.equal(listedStart(r, '2026-09-30'), '11:00')
  assert.equal(listedStart(r, '2026-10-01'), '10:00')
  for (const from of ['10:00', '11:00', '12:00'] as const) {
    assert.equal(revision.safeParse({ ...r, from }).success, false, from)
    assert.equal(listedStart({ ...r, from }, '2027-01-12'), null)
  }
  assert.equal(revision.safeParse({ ...timer(), from: r.from }).success, false)
})

it('rejects changed starts, missing seasons and overlapping dates', () => {
  const r = seasonalTimer()
  assert.ok(Array.isArray(r.from))
  const [summer, winter, spring] = r.from
  for (const from of [
    [summer, { ...winter, start: '10:00' }, spring],
    [summer, spring],
    [{ ...summer, through: '05-01' }, winter, spring],
  ])
    assert.equal(revision.safeParse({ ...r, from }).success, false)
})

for (const change of [
  { offerType: 'MARKET' },
  { clock: 'LOCAL' },
  { clock: 'unknown' },
  { until: '15:00' },
  { listedPrice: '0.000001' },
]) {
  it('rejects a Victorian listing outside review with ' + JSON.stringify(change), () => {
    assert.equal(revision.safeParse({ ...seasonalTimer(), ...change }).success, false)
  })
}

it('rejects a missing tariff marker alongside export prices, dates, or stored sales', () => {
  const row = missingFeedIn()
  assert.ok(revision.safeParse(row).success)
  assert.ok(!revision.safeParse({ ...row, creditDates: 'revision' }).success)
  const schedule = row.schedule!
  schedule.sell.default = '0.05'
  assert.ok(!revision.safeParse(row).success)
  schedule.sell.default = null
  schedule.stored = { default: '0.12', periods: [] }
  assert.ok(!revision.safeParse(row).success)
})
