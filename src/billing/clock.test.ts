import assert from 'node:assert/strict'
import { it } from 'node:test'
import { input } from '../../examples/comparison.ts'
import { compareScenario } from '../comparison/compare.ts'
import { terms } from '../../examples/blocks.ts'
import { plan, assumptions, household, winter } from '../../examples/opportunities.ts'
import { blockCalendar } from './blocks.ts'
import { compileSchedule } from './schedule.ts'
import { timingFor } from '../opportunities/window.ts'
import { assessDay } from '../opportunities/day.ts'
for (const [date, start, end, hours] of [
  ['2026-03-08', '2026-03-08T05:00:00.000Z', '2026-03-09T04:00:00.000Z', 23],
  ['2026-11-01', '2026-11-01T04:00:00.000Z', '2026-11-02T05:00:00.000Z', 25],
] as const) {
  it('counts exactly one Havana civil day of ' + hours + ' hours', () => {
    const range = { start, end, timeZone: 'America/Havana' }
    const timing = timingFor(date, 'LOCAL', range.timeZone, { startMinute: 0, endMinute: 1440 })
    assert.equal(timing?.dayStart, start)
    assert.equal(timing?.nextDayStart, end)
    assert.equal(timing?.minutes, hours * 60)
    const billing = compileSchedule(plan, range, assumptions.billing)
    assert.deepEqual(billing.blockers, [])
    assert.equal(billing.days.length, 1)
    assert.equal(blockCalendar(range, { ...terms, clock: 'LOCAL' }, 60).minutes.length, hours * 60)
    const home = { ...household, site: { ...household.site, timeZone: range.timeZone } }
    const result = assessDay(plan, home, range, assumptions, winter)
    assert.ok(result.alternatives)
    assert.equal(result.date, date)
    const empty = Array<number>(hours).fill(0)
    const comparison = compareScenario(
      {
        ...input,
        profile: home,
        scenario: { ...input.scenario, start, loadWh: empty, solarWh: empty },
      },
      [{ offer: plan, terms: assumptions }],
    )
    assert.deepEqual(comparison.rows[0]?.day?.range, range)
    const partial = { ...range, start: new Date(Date.parse(start) + 3600000).toISOString() }
    assert.ok(
      compileSchedule(plan, partial, assumptions.billing).blockers.some(
        (b) => b.code === 'partial-contract-day',
      ),
    )
  })
}
