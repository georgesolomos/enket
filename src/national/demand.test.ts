import assert from 'node:assert/strict'
import { it } from 'node:test'
import { hourlyWh } from './demand-data.ts'
import { dailyDemand, eveningDemand, householdWh, regionalUse } from './demand.ts'

it('retains all 24 projected hours in each region and season before slider rounding', () => {
  // Wh from the 2027 RBS extract, rounded per hour. See audit/market/whole-day.md.
  for (const [region, totals, summer, winter] of [
    ['ACT', [12496, 13465, 25750, 13146], 13, 19.7],
    ['NSW', [15006, 13747, 17978, 13509], 14.1, 15.8],
    ['QLD', [17538, 14275, 16193, 14471], 15.9, 15.2],
    ['SA', [14857, 12320, 14835, 12203], 13.7, 13.7],
    ['TAS', [13819, 16654, 29134, 19244], 16.2, 23.3],
    ['VIC', [11777, 10196, 12049, 11048], 11.3, 11.1],
  ] as const) {
    const data = hourlyWh[region]
    const readings = [data.summer, data.autumn, data.winter, data.spring]
    assert.deepEqual(
      readings.map((hours) => {
        assert.equal(hours.length, 24)
        assert.ok(hours.every((x) => x > 0 && Number.isInteger(x)))
        return hours.reduce<number>((a, b) => a + b, 0)
      }),
      totals,
    )
    assert.deepEqual(dailyDemand(region, regionalUse(region)), { summer, winter })
  }
})

it('keeps breakfast and late use when the four editable windows are zero', () => {
  const zero = { summerMiddayKWh: 0, winterMiddayKWh: 0, eveningKWh: 0, overnightKWh: 0 }
  const june = householdWh('ACT', 5, zero)
  assert.deepEqual(
    june,
    [
      0, 0, 0, 0, 610, 766, 1156, 1708, 1615, 1276, 1097, 0, 0, 0, 0, 807, 0, 0, 0, 0, 1629, 1450,
      1149, 831,
    ],
  )
  assert.deepEqual(householdWh('ACT', 7, zero), june)
  assert.deepEqual(householdWh('ACT', 11, zero), householdWh('ACT', 0, zero))
  const summerOnly = { ...zero, summerMiddayKWh: 4 }
  const noon = (month: number) => householdWh('ACT', month, summerOnly)[12]!
  assert.ok(noon(2) > 0 && noon(9) > 0)
  assert.equal(noon(3) + noon(8), 0)
  assert.equal(hourlyWh.ACT.winter[12], 875)
})

it('preserves each local hour under mild, ordinary, and busy evenings', () => {
  for (const region of Object.keys(hourlyWh) as (keyof typeof hourlyWh)[]) {
    for (let month = 0; month < 12; month++) {
      const normal = householdWh(region, month, regionalUse(region))
      const low = eveningDemand(normal, region, month, 'mild')
      const high = eveningDemand(normal, region, month, 'busy')
      for (const [hour, wh] of normal.entries()) {
        assert.equal(low[hour]! + high[hour]!, 2 * wh)
        assert.ok(low[hour]! >= 0)
        if (hour < 16 || hour >= 22) assert.equal(low[hour], wh)
        else assert.ok(low[hour]! < wh)
      }
      if (region === 'SA' && month === 5) {
        const totals = [low, normal, high].map((x) => x.slice(16, 22).reduce((a, b) => a + b))
        assert.deepEqual(totals, [3906, 5141, 6376])
      }
    }
  }
  assert.deepEqual(eveningDemand(Array(24).fill(0), 'SA', 0, 'busy'), Array(24).fill(0))
})
