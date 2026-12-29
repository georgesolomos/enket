import assert from 'node:assert/strict'
import { it } from 'node:test'
import { localWindow } from './calendar.ts'

const revision = { effectiveFrom: '2026-12-01T00:00:00Z', effectiveTo: null }
const date = '2026-12-31'

it('distinguishes a full local day ending at midnight from an empty window', () => {
  const day = { clock: 'LOCAL', from: '00:00', until: '24:00' } as const
  assert.deepEqual(localWindow(revision, date, day, 'Australia/Sydney'), {
    from: '00:00',
    until: '00:00',
    untilDate: '2027-01-01',
  })
  assert.equal(localWindow(revision, date, { ...day, until: '00:00' }, 'Australia/Sydney'), null)
})

it('preserves the day of either endpoint when AEST crosses local midnight', () => {
  const late = { clock: 'AEST', from: '23:00', until: '24:00' } as const
  assert.deepEqual(localWindow(revision, date, late, 'Australia/Adelaide'), {
    from: '23:30',
    until: '00:30',
    untilDate: '2027-01-01',
  })
  assert.deepEqual(localWindow(revision, date, late, 'Australia/Sydney'), {
    from: '00:00',
    until: '01:00',
    fromDate: '2027-01-01',
    untilDate: '2027-01-01',
  })
  const early = { ...late, from: '00:00', until: '02:00' }
  assert.deepEqual(localWindow(revision, date, early, 'Australia/Eucla'), {
    from: '22:45',
    until: '00:45',
    fromDate: '2026-12-30',
  })
})
