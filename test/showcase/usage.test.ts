import assert from 'node:assert/strict'
import { it } from 'node:test'
import { startingUsage, defaultUsage, withUsage, usageChanged } from '../../site/ui/usage.ts'
import { exampleUse } from '../../src/national/usage.ts'
import { request } from '../../src/national/request.ts'
import { regionalUse } from '../../src/national/demand.ts'

it('starts at the supply’s daily means, preserving the unmapped example', () => {
  assert.deepEqual(defaultUsage, { summerDailyKWh: 16, winterDailyKWh: 30.8 })
  const usage = regionalUse('VIC')
  const start = startingUsage({
    ...usage,
    usageRegion: 'VIC',
    heatingKW: usage.winterMiddayKWh / 4,
  })
  assert.deepEqual(start, { summerDailyKWh: 11.3, winterDailyKWh: 11.1 })
  assert.deepEqual(startingUsage({ ...exampleUse, overnightKWh: 9 }), {
    summerDailyKWh: 21,
    winterDailyKWh: 35.8,
  })
  assert.equal(usageChanged(start, start, true), false)
  assert.equal(usageChanged({ ...start, winterSolarKWh: 0 }, start, true), true)
  assert.equal(usageChanged({ ...start, winterSolarKWh: 0 }, start, false), false)
})

it('sends independent seasonal edits and ignores hidden solar data across the four homes', () => {
  for (const solar of [false, true])
    for (const battery of [false, true]) {
      const usage = {
        summerDailyKWh: 0,
        winterDailyKWh: 23.2,
        summerSolarKWh: 37.8,
        winterSolarKWh: 0,
      }
      const home = withUsage({ postcode: '5000', solar, battery }, usage)
      const parsed = request.parse({ at: '2026-12-29T04:00:00Z', home }).home
      assert.equal(parsed.summerDailyKWh, 0)
      assert.equal(parsed.winterDailyKWh, 23.2)
      assert.equal(parsed.summerSolarKWh, solar ? 37.8 : undefined)
      assert.equal(parsed.winterSolarKWh, solar ? 0 : undefined)
      assert.equal(parsed.heatingKW, undefined)
    }
})
