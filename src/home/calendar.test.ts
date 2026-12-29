import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { decisionDate, localWindow } from './calendar.ts'

describe('Adelaide credit dates and complete contract days', () => {
  const noon = { clock: 'LOCAL', from: '12:00', until: '15:00' } as const
  for (const [date, effectiveFrom, effectiveTo] of [
    // 25 hours in April, 23 in October. The window itself fits either way.
    ['2027-04-04', '2027-04-03T13:30:00Z', '2027-04-04T14:30:00Z'],
    ['2027-10-03', '2027-10-02T14:30:00Z', '2027-10-03T13:30:00Z'],
  ] as const) {
    it(`requires the whole local day on ${date} down to the last millisecond`, () => {
      const revision = { effectiveFrom, effectiveTo }
      assert.equal(decisionDate(Date.parse(effectiveFrom)), date)
      assert.equal(decisionDate(Date.parse(effectiveTo) - 1), date)
      assert.deepEqual(localWindow(revision, date, noon), { from: '12:00', until: '15:00' })
      const late = new Date(Date.parse(effectiveFrom) + 1).toISOString()
      const early = new Date(Date.parse(effectiveTo) - 1).toISOString()
      assert.equal(localWindow({ ...revision, effectiveFrom: late }, date, noon), null)
      assert.equal(localWindow({ ...revision, effectiveTo: early }, date, noon), null)
    })
  }

  it('checks both midnights in fixed AEST even when local summer time starts', () => {
    const revision = { effectiveFrom: '2027-10-02T14:00:00Z', effectiveTo: '2027-10-03T14:00:00Z' }
    const fixed = { ...noon, clock: 'AEST' } as const
    assert.deepEqual(localWindow(revision, '2027-10-03', fixed), { from: '12:30', until: '15:30' })
    assert.equal(
      localWindow({ ...revision, effectiveTo: '2027-10-03T13:30:00Z' }, '2027-10-03', fixed),
      null,
    )
  })

  it('withholds skipped and disjoint repeated windows', () => {
    const revision = { effectiveFrom: '2027-01-01T00:00:00Z', effectiveTo: null }
    const timer = { ...noon, from: '02:15', until: '02:45' }
    assert.equal(localWindow(revision, '2027-10-03', timer), null)
    assert.equal(localWindow(revision, '2027-04-04', timer), null)
  })
})

it('converts a fixed summer timer at the premises independently of the host', () => {
  const revision = { effectiveFrom: '2026-12-31T14:00:00Z', effectiveTo: null }
  const window = { clock: 'AEST', from: '11:00', until: '14:00' } as const
  assert.deepEqual(localWindow(revision, '2027-01-01', window, 'Australia/Sydney'), {
    from: '12:00',
    until: '15:00',
  })
  assert.equal(
    localWindow(revision, '2027-01-01', { ...window, clock: 'LOCAL' }, 'Australia/Sydney'),
    null,
  )
})

it('uses the site date for the half hour between Sydney and Adelaide rollover', () => {
  const at = Date.parse('2027-06-30T14:00:00Z')
  assert.equal(decisionDate(at, 'Australia/Sydney'), '2027-07-01')
  assert.equal(decisionDate(at, 'Australia/Adelaide'), '2027-06-30')
})
