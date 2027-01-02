import assert from 'node:assert/strict'
import { it } from 'node:test'
import { qualifies } from './incentives.ts'
import { kWh } from './day.ts'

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
      assert.equal(qualifies(readings), delta < 0n)
    }
  }
})
it('does not average a missing or unsplit hour across the evening', () => {
  assert.equal(qualifies([row(1080, 1140), row(1200, 1260)]), false)
  assert.equal(qualifies([row(1080, 1260)]), false)
})
