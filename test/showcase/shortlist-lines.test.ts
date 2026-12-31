import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { actionFor, freeWindow } from '../../site/ui/shortlist-lines.ts'

describe('Listed free hours', () => {
  const buy = { track: 'buy' as const, from: '11:00', until: '15:00', priceAUDPerKWh: '0.00' }
  it('shows the hours without inventing an allowance', () => {
    assert.deepEqual(freeWindow([buy]), { hours: '11:00–15:00', allowance: 'Unknown' })
    const tier = { firstKWh: 24, shared: true, excessAUDPerKWh: null }
    assert.equal(freeWindow([{ ...buy, tier }]).allowance, '24 kWh shared, excess unknown')
  })
  it('does not count missing prices, very low prices, or zero export credits as free purchases', () => {
    for (const priceAUDPerKWh of [null, '', '0.00001']) {
      const bands = [
        { ...buy, priceAUDPerKWh },
        { ...buy, track: 'sell' as const },
      ]
      assert.equal(freeWindow(bands).hours, 'Not listed')
    }
  })
})

describe('Actions for this home', () => {
  const sell = { effort: ['stored-sale'] }
  const keep = { effort: [] }
  const row = {
    annualAUD: { status: 'indicative' as const, value: '0' },
    blocks: [],
    summer: sell,
    winter: keep,
  }
  it('distinguishes an occasional sale from a year-round routine', () => {
    assert.equal(actionFor(row, 'stored-sale'), 'Summer only')
    assert.equal(actionFor({ ...row, winter: sell }, 'stored-sale'), 'Both seasons')
    assert.equal(actionFor({ ...row, summer: keep, winter: sell }, 'stored-sale'), 'Winter only')
    assert.equal(actionFor({ ...row, summer: keep }, 'stored-sale'), 'No')
  })
  it('withholds routine advice on a blocked plan or incomplete year', () => {
    assert.equal(actionFor({ ...row, blocks: ['closed'] }, 'stored-sale'), 'Unavailable')
    assert.equal(actionFor({ ...row, winter: undefined }, 'stored-sale'), 'Unavailable')
    assert.equal(
      actionFor(
        { ...row, annualAUD: { status: 'held', reasons: ['import-limit'] } },
        'stored-sale',
      ),
      'Unavailable',
    )
  })
})
