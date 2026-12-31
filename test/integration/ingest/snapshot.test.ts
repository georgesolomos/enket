import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, type TestContext } from 'node:test'
import { refresh, verify, load, type Snapshot } from '../../../src/ingest/snapshot.ts'
import { httpReader, type Reader } from '../../../src/ingest/source.ts'
import { task, queue } from '../../../src/ingest/review.ts'
import { atomic, canonical, exclusive, put, read } from '../../../src/ingest/store.ts'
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

describe('private attempt history', () => {
  it('retains the old observation through exhausted retries and replays smaller pages', async (t) => {
    const { reader } = createRetailer()
    const options = captureOptions(t, reader)
    const good = retailer(await refresh(options))
    const pauses: number[] = []
    const failed = await refresh({
      ...options,
      now: () => new Date('2026-12-03T00:00:00Z'),
      reader: httpReader(
        async () => new Response(null, { status: 503 }),
        async (ms) => pauses.push(ms),
      ),
    })
    const saved = retailer(failed)
    assert.match(saved.error ?? '', /HTTP 503/)
    assert.deepEqual(pauses, [1000, 2000])
    assert.equal(saved.lastSuccess, good.lastSuccess)
    assert.deepEqual(saved.pages, good.pages)
    assert.deepEqual(
      saved.rejected?.[0]?.attempts?.map((a) => a.status),
      [503, 503, 503],
    )
    assert.deepEqual(saved.withdrawn, [])
    const recovered = await refresh({
      ...options,
      pageSize: 950,
      now: () => new Date('2026-12-04T00:00:00Z'),
      reader: httpReader(async (url) => {
        assert.match(String(url), /page-size=950/)
        return new Response(new Uint8Array(await reader({ url: String(url), version: 1 })), {
          headers: { 'x-v': '1', etag: '"abc"', 'Set-Cookie': 'private-token' },
        })
      }),
    })
    const current = retailer(recovered)
    assert.equal(current.error, null)
    assert.equal(current.rejected, undefined)
    assert.equal(current.pages[0]?.attempts?.[0]?.status, 200)
    assert.match(JSON.stringify(current.pages), /abc/)
    assert.doesNotMatch(JSON.stringify(current.pages), /private-token/)
    assert.deepEqual(current.plans, good.plans)
    assert.equal((await verify(options.root)).verified, 1)
    assert.equal((await verify(options.root, failed.id)).verified, 1)
  })
  it('quarantines a malformed replacement without claiming the previous ID disappeared', async (t) => {
    const { reader, listing, contract } = createRetailer()
    const options = captureOptions(t, reader)
    const good = retailer(await refresh(options))
    listing.planId = 'replacement'
    contract.tariffPeriod[0]!.timeOfUseRates = []
    const bad = retailer(await refresh(options))
    assert.match(bad.error ?? '', /Invalid or unsupported import block/)
    assert.deepEqual(bad.plans, good.plans)
    assert.deepEqual(bad.withdrawn, [])
    const rejected = bad.rejected?.find((r) => r.version === 3)
    assert.ok(rejected?.sha256)
    assert.match(read(options.root, rejected.sha256).toString(), /"timeOfUseRates":\[\]/)
    assert.equal((await verify(options.root)).verified, 1)
  })
  it('does not treat a misspelt customer class as withdrawal', async (t) => {
    const { reader, listing } = createRetailer()
    const options = captureOptions(t, reader)
    await refresh(options)
    listing.customerType = 'RESIDENTAL'
    const bad = retailer(await refresh(options))
    assert.match(bad.error ?? '', /Invalid electricity listing/)
    assert.deepEqual(bad.withdrawn, [])
  })
})

it('bounds pagination before following an advertised next page', async (t) => {
  const { listing } = createRetailer()
  let calls = 0
  const options = captureOptions(t, async () => {
    calls++
    return Buffer.from(
      JSON.stringify({ data: { plans: [listing] }, meta: { totalPages: 17, totalRecords: 17 } }),
    )
  })
  assert.match(retailer(await refresh(options)).error ?? '', /page limit/)
  assert.equal(calls, 1)
})
it('orders opaque IDs by code unit even when locale order differs', async (t) => {
  const { reader, listing, rows } = createRetailer()
  rows.push({ ...listing, planId: 'Z' })
  const result = retailer(await refresh(captureOptions(t, reader)))
  assert.deepEqual(
    result.plans.map((p) => p.id),
    ['Z', 'one@EME'],
  )
})
it('keeps last confirmed changes through a failed and omitted refresh without another removal', async (t) => {
  const { reader, listing, rows } = createRetailer()
  rows.push({ ...listing, planId: 'two' })
  const opts = captureOptions(t, reader)
  await refresh(opts)
  rows.splice(0, 2, { ...listing, customerType: 'BUSINESS' }, { ...listing, planId: 'new' })
  const broken = {
    ...opts,
    reader: async (spec: Parameters<Reader>[0]) => {
      if (spec.url.endsWith('page=2')) throw Error('lost second page')
      return reader(spec)
    },
  }
  const failed = retailer(await refresh(broken))
  assert.match(failed.error ?? '', /lost second page/)
  assert.deepEqual(failed.withdrawn, [])
  const good = await refresh(opts)
  const changes = {
    confirmedAt: new Date(capturedAt).toISOString(),
    withdrawn: ['two'],
    reclassified: ['one@EME'],
  }
  assert.deepEqual(retailer(good).withdrawn, changes.withdrawn)
  assert.deepEqual(retailer(good).reclassified, changes.reclassified)
  for (const result of [await refresh({ ...opts, endpoints: ['other'] }), await refresh(broken)]) {
    const old = retailer(result)
    assert.deepEqual(old.withdrawn, [])
    assert.deepEqual(old.reclassified, [])
    assert.deepEqual(old.lastChanges, changes)
    assert.equal((await verify(opts.root, result.id)).verified, 2)
  }
  const next = retailer(await refresh(opts))
  assert.deepEqual(next.withdrawn, [])
  assert.deepEqual(next.reclassified, [])
  assert.equal(next.lastChanges, undefined)
})

it('admits sixteen complete pages and rejects a changed page count mid-run', async (t) => {
  const { reader, listing, rows } = createRetailer()
  for (let n = 2; n <= 16; n++) rows.push({ ...listing, planId: String(n) })
  const options = captureOptions(t, reader)
  const good = retailer(await refresh(options))
  assert.equal(good.error, null)
  assert.equal(good.pages.length, 16)
  const bad = retailer(
    await refresh({
      ...options,
      reader: async (spec) => {
        const body = await reader(spec)
        if (!spec.url.endsWith('page=2')) return body
        const value = JSON.parse(body.toString())
        value.meta.totalPages = 15
        return Buffer.from(JSON.stringify(value))
      },
    }),
  )
  assert.match(bad.error ?? '', /Pagination changed/)
  assert.deepEqual(bad.pages, good.pages)
})

describe('removal evidence belongs to the retailer’s last complete listing', () => {
  async function savedListing(t: TestContext, format: 'legacy' | 'v2') {
    const { reader, listing, rows } = createRetailer()
    rows.push({ ...listing, planId: 'BIZ1@EME', customerType: 'BUSINESS' })
    const options = captureOptions(t, reader)
    const snapshot = await refresh(options)
    const entry = retailer(snapshot)
    if (format === 'legacy') {
      delete entry.collection
      delete entry.selectionVersion
      delete entry.reclassified
      entry.withdrawn = ['BIZ1@EME']
    }
    const save = () => put(options.root, Buffer.from(canonical(snapshot.data)))
    return { options, entry, save }
  }

  it('keeps a legacy business withdrawal verifiable across omission and failure until success', async (t) => {
    const { options, entry, save } = await savedListing(t, 'legacy')
    const original = save()
    atomic(join(options.root, 'latest.json'), { snapshot: original })
    assert.equal((await verify(options.root)).verified, 1)

    const later = { ...options, now: () => new Date('2026-12-02T00:00:00Z') }
    const omitted = await refresh({ ...later, endpoints: ['other'] })
    const failed = await refresh({
      ...later,
      reader: async () => {
        throw Error('offline')
      },
    })
    assert.match(retailer(failed).error ?? '', /offline/)
    for (const snapshot of [omitted, failed]) {
      const retained = retailer(snapshot)
      assert.deepEqual(retained.withdrawn, [])
      assert.deepEqual(retained.reclassified, [])
      assert.deepEqual(retained.lastChanges, {
        confirmedAt: new Date(capturedAt).toISOString(),
        withdrawn: ['BIZ1@EME'],
        reclassified: [],
      })
      assert.equal((await verify(options.root, snapshot.id)).verified, 2)
    }

    const next = retailer(await refresh(later))
    assert.equal(next.collection?.version, 2)
    assert.equal(next.lastChanges, undefined)
    assert.deepEqual(next.withdrawn, [])
    assert.deepEqual(next.reclassified, [])
    assert.equal((await verify(options.root)).verified, 2)
    assert.deepEqual(load(options.root, original)?.data.retailers['grid'], entry)
    assert.equal((await verify(options.root, original)).verified, 1)
  })

  for (const format of ['legacy', 'v2'] as const) {
    it('rejects a retained confirmation from a different listing for ' + format, async (t) => {
      const { options, entry, save } = await savedListing(t, format)
      entry.lastChanges = {
        confirmedAt: '2026-12-02T00:00:00Z',
        withdrawn: ['gone'],
        reclassified: [],
      }
      await assert.rejects(verify(options.root, save()), /Invalid retained changes/)
    })
  }

  for (const [field, id] of [
    ['withdrawn', 'BIZ1@EME'],
    ['reclassified', 'one@EME'],
    ['reclassified', 'gone'],
  ] as const) {
    it('rejects current and retained v2 ' + field + ' for ' + id, async (t) => {
      const { options, entry, save } = await savedListing(t, 'v2')
      entry[field] = [id]
      await assert.rejects(verify(options.root, save()), /Invalid removal/)
      entry[field] = []
      entry.lastChanges = {
        confirmedAt: new Date(capturedAt).toISOString(),
        withdrawn: [],
        reclassified: [],
        [field]: [id],
      }
      await assert.rejects(verify(options.root, save()), /Invalid retained changes/)
    })
  }
})
