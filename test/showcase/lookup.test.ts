import assert from 'node:assert/strict'
import { it } from 'node:test'
import { matches, listingMatches, supplyLabel, versionDates } from '../../site/ui/lookup.ts'
import { recurring, strategy, timer } from '../fixtures/national.ts'

const first = { label: 'Sunny Day', facts: { endpoint: 'A', planId: '001@EX' }, visible: true }
const closed = { ...first, visible: false, enrolment: 'closed' }
const similar = { label: 'Sunny Day Plus', facts: { endpoint: 'A', planId: '001@OTHER' } }
const other = { ...first, facts: { endpoint: 'B', planId: '001@EX' } }
const versions = [first, closed, similar, other]

it('keeps all local versions for the chosen retailer and searches only plan names', () => {
  assert.deepEqual(matches(versions, '', 'name', ''), [])
  assert.deepEqual(matches(versions, 'A', 'name', ''), [first, closed, similar])
  assert.deepEqual(matches(versions, 'A', 'name', ' DAY p '), [similar])
  assert.deepEqual(matches(versions, 'A', 'name', '001@EX'), [])
})

it('matches the exact retailer and ID without choosing among revisions', () => {
  assert.deepEqual(matches(versions, 'A', 'id', ' 001@EX '), [first, closed])
  assert.deepEqual(matches(versions, 'B', 'id', '001@EX'), [other])
  for (const id of ['', '001', '001@ex', '1@EX', 'Sunny Day'])
    assert.deepEqual(matches(versions, 'A', 'id', id), [])
})

it('keeps missing supply distinct from zero and includes GST before rounding', () => {
  const plan = recurring()
  assert.equal(supplyLabel({ ...plan, supplyAUD: '1.8823' }), '$2.07/day')
  assert.equal(supplyLabel({ ...plan, supplyAUD: '0', purchaseGST: 'included' }), '$0.00/day')
  for (const row of [{ ...plan, supplyAUD: null }, timer(), strategy()])
    assert.equal(supplyLabel(row), 'Daily charge unknown')
  const rates = {
    dailyAUD: '1.206',
    middayAUDPerKWh: '0.30',
    eveningAUDPerKWh: '0.30',
    nightAUDPerKWh: '0.30',
  }
  assert.equal(supplyLabel({ ...strategy(), rates }), '$1.21/day')
})

it('distinguishes same-day revisions in the supply zone without involving another retailer', () => {
  const start = '2026-06-30T14:30:00Z'
  const update = '2026-07-01T01:00:00Z'
  const facts = { ...first.facts, key: 'a', effectiveFrom: start, lastUpdated: start }
  const rows = [
    { facts },
    { facts: { ...facts, key: 'b', lastUpdated: update } },
    { facts: { ...facts, key: 'c', endpoint: 'B' } },
  ]
  const dates = versionDates(rows, 'Australia/Adelaide')
  assert.equal(dates.get('a'), '1 July 2026 · Updated 2026-06-30T14:30:00Z')
  assert.equal(dates.get('b'), '1 July 2026 · Updated 2026-07-01T01:00:00Z')
  assert.equal(dates.get('c'), '1 July 2026')
  assert.equal(versionDates([{ facts }], null).get('a'), '30 June 2026 UTC')
})

it('finds a seller across spaces and hyphens without weakening a bill ID', () => {
  const listing = { endpoint: 'sample-energy', name: 'Solar Special', planId: 'B-12@ABC' }
  for (const search of ['Sample Energy', 'sampleenergy', 'b-12@abc', 'solar special', '  '])
    assert.equal(listingMatches(listing, search), true)
  for (const search of ['b12@abc', 'ABC Solar', 'other seller'])
    assert.equal(listingMatches(listing, search), false)
})

it('uses a full-year supply charge and flags charges that depend on dates', () => {
  const change = { from: '01-01', through: '12-31', price: '1.20' }
  const automatic = {
    circuits: [],
    holds: [],
    metering: null,
    membership: null,
    guaranteed: null,
    changes: [change],
  }
  const plan = { ...recurring(), purchaseGST: 'add-10-percent' as const, automatic }
  assert.equal(supplyLabel(plan, true), '$1.32/day')
  change.through = '06-30'
  assert.equal(supplyLabel(plan, true), 'varies')
  assert.equal(supplyLabel(plan), 'Daily charge varies')
  assert.equal(supplyLabel(timer(), true), 'unknown')
})

it('finds an owner quote by name and keeps its key out of public ID searches', () => {
  const facts = { endpoint: 'agl', planId: 'owner-agl-battery-rewards' }
  const row = { label: 'Battery Rewards', facts }
  const listing = { ...facts, name: row.label }
  assert.equal(listingMatches(listing, 'battery rewards'), true)
  assert.equal(listingMatches(listing, facts.planId), false)
  assert.deepEqual(matches([row], 'agl', 'name', 'rewards'), [row])
  assert.deepEqual(matches([row], 'agl', 'id', facts.planId), [])
})
