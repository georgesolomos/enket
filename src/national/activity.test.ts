import assert from 'node:assert/strict'
import { it } from 'node:test'
import { settings } from '../../test/fixtures/national.ts'
import { activities, serve, qualifiesHourly } from './activity.ts'
import { kWh, input } from './day.ts'
import type { Period } from './schedule.ts'

it('serves a busy evening before later use, even across unrelated tariff cuts', () => {
  const home = { ...settings({ solar: false }), usageRegion: 'SA' as const }
  function evening(periods: Period[]) {
    const [today, next] = activities(
      home,
      {
        clock: 'LOCAL',
        buy: { default: '0.30', periods: [] },
        sell: { default: '0.01', periods },
      },
      '2027-06-02',
      'all',
    )
    const first = today!.late[0]!.deliverable
    const budget = today!.evening.reduce((n, r) => n + r.deliverable, 0n) + first + kWh / 10n
    today!.rows.find((x) => x.from === 720)!.charge = input(budget)
    serve(today!, next!)
    const readings = today!.late
    assert.equal(readings[0]!.house, 0n)
    assert.equal(readings[1]!.served, kWh / 10n)
    assert.equal(readings[2]!.served, 0n)
    assert.equal(next!.opening, 0n)
    return readings.map((r) => r.house)
  }
  assert.deepEqual(
    evening([]),
    evening([{ from: '17:21', until: '19:43', price: '0.05', days: 'daily' }]),
  )
})

const limit = (3n * kWh) / 100n
function row(from: number, until: number, house = 0n, charge = 0n, dedicated = 0n) {
  return { from, until, house, charge, dedicated }
}
it('withholds disputed equality in each local hour, including split imports', () => {
  for (const minute of [1080, 1140, 1200]) {
    for (const delta of [-1n, 0n, 1n]) {
      const readings = [
        row(1020, 1080, kWh),
        ...[1080, 1140, 1200].flatMap((start) =>
          start === minute
            ? [
                row(start, start + 30, limit / 3n),
                row(start + 30, start + 60, 0n, limit / 3n, limit / 3n + delta),
              ]
            : [row(start, start + 60, limit - 1n)],
        ),
        row(1260, 1320, kWh),
      ]
      assert.equal(qualifiesHourly(readings), delta < 0n)
    }
  }
})
it('does not average a missing or unsplit hour across the evening', () => {
  assert.equal(qualifiesHourly([row(1080, 1140), row(1200, 1260)]), false)
  assert.equal(qualifiesHourly([row(1080, 1260)]), false)
})
