import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, type TestContext } from 'node:test'
import { refresh, verify, load, type Snapshot } from '../../../src/ingest/snapshot.ts'
import type { Reader } from '../../../src/ingest/source.ts'
import { task, queue } from '../../../src/ingest/review.ts'
import { exclusive } from '../../../src/ingest/store.ts'
import { capturedAt, createRetailer } from '../../fixtures/retailer.ts'
import { createTempDirectory } from '../../helpers/temp-directory.ts'

function retailer(snapshot: { data: Snapshot }, endpoint = 'grid') {
  const entry = snapshot.data.retailers[endpoint]
  assert.ok(entry, 'Missing retailer ' + endpoint)
  return entry
}

function captureOptions(t: TestContext, reader: Reader) {
  return {
    root: createTempDirectory(t),
    endpoints: ['grid'],
    reader,
    delayMs: 0,
    now: () => new Date(capturedAt),
  }
}

describe('catalogue refresh', () => {
  it('uses the cached detail until it is exactly seven days old', async (t) => {
    const { reader, details } = createRetailer()
    const options = captureOptions(t, reader)
    await refresh(options)

    await refresh({ ...options, now: () => new Date('2026-12-07T23:59:59.999Z') })
    assert.deepEqual(details, ['one@EME'])

    await refresh({ ...options, now: () => new Date('2026-12-08T00:00:00Z') })
    assert.deepEqual(details, ['one@EME', 'one@EME'])
  })

  it('defers wholesale details and preserves the original pages after withdrawal', async (t) => {
    const { reader, listing, rows, details } = createRetailer()
    rows.push({ ...listing, planId: 'two', displayName: 'Wholesale prices' })
    const options = captureOptions(t, reader)
    const first = await refresh(options)
    assert.deepEqual(retailer(first).deferred, ['two'])
    assert.deepEqual(details, ['one@EME'])

    rows.length = 0
    const last = await refresh(options)

    assert.deepEqual(retailer(last).withdrawn, ['one@EME', 'two'])
    assert.equal((await verify(options.root, first.id)).verified, 1)
    assert.equal((await verify(options.root)).verified, 0)
  })

  it('leaves a successful neighbour available when a new retailer fails', async (t) => {
    const options = captureOptions(t, createRetailer().reader)
    const first = await refresh(options)

    const other = await refresh({
      ...options,
      endpoints: ['second'],
      reader: async () => {
        throw Error('offline')
      },
    })

    assert.equal(other.data.parent, first.id)
    assert.deepEqual(retailer(other), retailer(first))
    const second = retailer(other, 'second')
    assert.equal(second.lastSuccess, null)
    assert.match(second.error ?? '', /offline/)
    assert.equal((await verify(options.root)).verified, 1)
  })
})

describe('retaining the last good listing', () => {
  for (const [failure, expected] of [
    ['interrupted page', /interrupted/],
    ['duplicate page', /Duplicate plan new/],
    ['incomplete listing', /Incomplete listing/],
    ['mismatched detail', /Detail mismatch .* planId/],
  ] as const) {
    it(`defers withdrawal until recovery on failure (${failure})`, async (t) => {
      const { reader, rows, listing, contract } = createRetailer()
      const options = captureOptions(t, reader)
      const initial = retailer(await refresh(options))
      assert.equal(initial.error, null)
      rows.splice(0, 1, { ...listing, planId: 'new' }, { ...listing, planId: 'more' })
      const broken: Reader = async (request) => {
        if (request.version === 3 && failure === 'mismatched detail') {
          return Buffer.from(
            JSON.stringify({ data: { ...listing, electricityContract: contract } }),
          )
        }
        const url = new URL(request.url)
        if (url.searchParams.get('page') === '2') {
          if (failure === 'interrupted page') throw Error('interrupted')
          if (failure === 'duplicate page') {
            url.searchParams.set('page', '1')
            return reader({ ...request, url: url.href })
          }
          if (failure === 'incomplete listing') {
            return Buffer.from(
              JSON.stringify({ data: { plans: [] }, meta: { totalPages: 2, totalRecords: 2 } }),
            )
          }
        }
        return reader(request)
      }

      const failed = retailer(await refresh({ ...options, reader: broken }))

      assert.match(failed.error ?? '', expected)
      assert.deepEqual(failed.plans, initial.plans)
      assert.deepEqual(failed.withdrawn, [])
      const [job] = queue(options.root, options.now()).jobs
      assert.ok(job)
      assert.equal(job.state, 'stale')
      assert.throws(() => task(options.root, job.reviewId), /refresh failed/)

      const recovered = retailer(await refresh(options))
      assert.equal(recovered.error, null)
      assert.deepEqual(recovered.withdrawn, ['one@EME'])
      assert.equal((await verify(options.root)).verified, 2)
    })
  }
})

describe('archive integrity', () => {
  it('excludes concurrent publishers without creating a snapshot', async (t) => {
    const options = captureOptions(t, createRetailer().reader)

    await exclusive(options.root, async () => {
      await assert.rejects(refresh(options), /EEXIST/)
    })

    assert.equal(load(options.root), null)
  })

  it('rejects a damaged detail during replay', async (t) => {
    const options = captureOptions(t, createRetailer().reader)
    const ref = retailer(await refresh(options)).plans[0]?.detail
    assert.ok(ref)
    writeFileSync(join(options.root, 'objects', ref.sha256), 'corrupt')

    await assert.rejects(verify(options.root), /Corrupt/)
  })
})
