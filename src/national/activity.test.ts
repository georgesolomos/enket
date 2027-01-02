import assert from 'node:assert/strict'
import { it } from 'node:test'
import { settings } from '../../test/fixtures/national.ts'
import { activities, serve } from './activity.ts'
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
