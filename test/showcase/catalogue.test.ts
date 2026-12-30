import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { catalogueAge, catalogueTime, sourceStatus } from '../../site/ui/catalogue.ts'

describe('How old are these prices?', () => {
  it('keeps an unknown age separate from a just generated file', () => {
    assert.equal(catalogueAge(null), 'Age unknown')
    assert.equal(catalogueAge(0), 'Less than an hour old')
    assert.equal(catalogueAge(3599999), 'Less than an hour old')
    assert.equal(catalogueAge(3600000), '1 hour old')
    assert.equal(catalogueAge(86400000), '1 day old')
    assert.equal(catalogueAge(100800000), '1 day and 4 hours old')
    assert.equal(catalogueAge(176400000), '2 days and 1 hour old')
  })

  it('identifies a failed source check even when the last observation was recent', () => {
    assert.equal(
      sourceStatus({ ageMs: 3600000, failed: true, stale: true }),
      '1 hour old · Last check failed',
    )
    assert.equal(
      sourceStatus({ ageMs: 604800000, failed: false, stale: true }),
      '7 days old · Review needed',
    )
    assert.equal(
      sourceStatus({ ageMs: null, failed: true, stale: true }),
      'Age unknown · Last check failed',
    )
    assert.equal(sourceStatus(undefined), 'Age unknown')
  })

  it('gives the review deadline in UTC on either side of local midnight', () => {
    assert.equal(catalogueTime('2027-01-04T10:30:00+10:30'), '4 Jan 2027, 00:00 UTC')
  })
})
