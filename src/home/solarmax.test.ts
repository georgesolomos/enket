import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { schedule } from './solarmax.ts'

describe('SolarMax tariff clock', () => {
  // Half-hour slots in Adelaide. During standard time 23:30 is already
  // midnight AEST. During daylight saving 00:00 is still the previous day.
  const local = { night: 0, morning: 12, free: 22, peak: 30, sale: 36, nextNight: 48 }
  const summer = { night: 1, morning: 13, free: 23, peak: 31, sale: 37, nextNight: 48 }
  const winter = { night: 0, morning: 11, free: 21, peak: 29, sale: 35, nextNight: 47 }

  for (const [date, fixed] of [
    ['2027-04-03', summer],
    ['2027-04-04', { ...winter, night: summer.night }],
    ['2027-10-02', winter],
    ['2027-10-03', { ...summer, night: winter.night }],
  ] as const) {
    for (const [clock, boundaries] of [
      ['LOCAL', local],
      ['AEST', fixed],
    ] as const) {
      it(`places the import periods and evening sale on ${date} under ${clock}`, () => {
        const { night, morning, free, peak, sale, nextNight } = boundaries
        const expected = Array<string>(48).fill('shoulder')
        expected.fill('midnightTo6', night, morning)
        expected.fill('midnightTo6', nextNight)
        expected.fill('midday', free, free + 6)
        expected.fill('peak', peak, peak + 12)
        const slots = Array.from({ length: 48 }, (_, i) => i)

        const tariff = schedule(clock, date)

        assert.deepEqual(slots.map(tariff.buy), expected)
        assert.deepEqual(slots.filter(tariff.evening), slots.slice(sale, sale + 6))
      })
    }
  }
})
