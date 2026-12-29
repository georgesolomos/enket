import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createStaticCatalogue } from '../../../src/national/snapshot.ts'
import { portability } from '../../helpers/portability.ts'

it('retains the last mixed comparison across a rehashed replacement before a reviewed withdrawal', async () => {
  const files = new Map<string, string>()
  const session = createStaticCatalogue(async (path) => {
    const raw = files.get(path)
    assert.ok(raw)
    return raw
  })
  await portability(files, async (q, refresh, failure) => {
    if (failure) {
      assert.equal(refresh, true)
      await assert.rejects(session.refresh(q.home.postcode), failure.refresh)
      return { failed: true }
    }
    if (refresh) await session.refresh(q.home.postcode)
    return session.compare(q)
  })
})
