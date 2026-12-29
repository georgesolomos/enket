import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createRequest } from '../../test/fixtures/home.ts'
import { ausgrid } from '../ingest/regional-reviews.ts'
import { request } from './day.ts'
import { compareDatedRegion } from './dated-region.ts'

it('distinguishes a withdrawn reference from one at its exclusive end', () => {
  const review = ausgrid[1]
  const postcode = '2000'
  const key = review.keys[postcode]
  const query = request.parse(
    createRequest({ home: { postcode }, current: key, at: review.effectiveTo }),
  )
  const expired = compareDatedRegion([{ review, postcode, key }], query)
  assert.equal(expired.emptyReason, 'outside-effective-dates')
  assert.deepEqual(expired.reference, { key, status: 'held', reasons: ['outside-effective-dates'] })
  const withdrawn = compareDatedRegion([], query)
  assert.equal(withdrawn.emptyReason, 'no-reviewed-plans')
  assert.deepEqual(withdrawn.reference, { key, status: 'held', reasons: ['missing-revision'] })
})
