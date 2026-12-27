import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Rate } from './model.ts'
import { rateAt } from './rates.ts'

describe('rateAt', () => {
  const free: Rate = {
    window: { from: '12-01', through: '02-29', days: [1], startMinute: 660, endMinute: 840 },
    unitPrice: '0',
  }
  const at = { monthDay: '01-12', day: 1, minute: 660 } as const

  it('distinguishes a missing price at 10:59 from free electricity at 11:00', () => {
    const before = rateAt([free], { ...at, minute: 659 })
    const start = rateAt([free], at)

    assert.deepEqual(before, { status: 'missing' })
    assert.deepEqual(start, { status: 'priced', rate: free })
  })

  it('switches to the adjacent paid rate at 14:00', () => {
    const paid = {
      window: { ...free.window, startMinute: 840, endMinute: 1440 },
      unitPrice: '0.32',
    }

    const result = rateAt([free, paid], { ...at, minute: 840 })

    assert.deepEqual(result, { status: 'priced', rate: paid })
  })

  describe('when the season crosses New Year', () => {
    for (const monthDay of ['12-01', '02-29']) {
      it(`includes the boundary date ${monthDay}`, () => {
        const result = rateAt([free], { ...at, monthDay })

        assert.equal(result.status, 'priced')
      })
    }

    it('leaves a winter date unpriced', () => {
      const result = rateAt([free], { ...at, monthDay: '06-01' })

      assert.equal(result.status, 'missing')
    })
  })

  it('leaves an uncovered weekday unpriced even during the season', () => {
    const result = rateAt([free], { ...at, day: 2 })

    assert.equal(result.status, 'missing')
  })

  it('reports ambiguity when free and paid rates overlap', () => {
    const paid = { ...free, unitPrice: '0.44' }

    const result = rateAt([free, paid], at)

    assert.equal(result.status, 'ambiguous')
  })
})
