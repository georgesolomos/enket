import assert from 'node:assert/strict'
import { it } from 'node:test'
import { day } from '../../examples/billing.ts'
import { plan, assumptions } from '../../examples/opportunities.ts'
import { compileSchedule } from './schedule.ts'
for (const startTime of ['13:59', '14:01']) {
  it('removes the entire purchase schedule on a late gap or overlap at ' + startTime, () => {
    const offer = structuredClone(plan)
    offer.interpretation.imports.bands[2]!.windows![0]!.startTime = startTime
    const s = compileSchedule(offer, day, assumptions.billing)
    assert.deepEqual(
      s.blockers.map((b) => b.affects),
      ['imports'],
    )
    assert.ok(s.segments.length && s.segments.every((p) => p.imports === null && p.exports))
  })
}
it('carries a full inclusive day past midnight under its starting weekday', () => {
  const offer = structuredClone(plan)
  const bands = offer.interpretation.imports.bands
  bands.splice(1)
  Object.assign(bands[0]!.windows![0]!, { startTime: '22:00', endTime: '21:59' })
  const s = compileSchedule(offer, day, {
    ...assumptions.billing,
    windowEnd: 'inclusive',
    exportOption: 'disabled',
  })
  assert.deepEqual(s.blockers, [])
  assert.deepEqual(
    s.segments.map((p) => [p.startMinute, p.endMinute, p.imports?.unitPrice]),
    [
      [0, 1320, '0.40'],
      [1320, 1440, '0.40'],
    ],
  )
})
