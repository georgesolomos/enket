// Private replay only. Stage discovery responses as a tiny, isolated collector
// population. Hypothetical decisions never reach the owner's journal.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { ausgrid, ausnet } from '../../src/ingest/regional-reviews.ts'
import { refresh } from '../../src/ingest/snapshot.ts'
import { detailRequest } from '../../src/ingest/source.ts'
import { managedRegion } from '../../src/ingest/managed.ts'
import { record, replay } from '../../src/ingest/history.ts'
import { discoveryCaptures } from './captures.mjs'

const rows = discoveryCaptures()
const at = '2026-12-29T00:00:00Z'
const expires = '2027-06-30T14:00:00Z'
const hours = { from: '11:00', until: '14:00', clock: 'LOCAL' }
const cases = [
  [ausgrid[0], '2000', 'clock', hours],
  [ausnet[0], '3075', 'allowance', { ...hours, dailyKWh: 24, per: 'connection' }],
  [ausnet[1], '3075', 'claim', { displayOnly: true, price: null }],
]
const root = mkdtempSync(join(tmpdir(), 'enket-regional-'))
try {
  for (const [pin, postcode, field, value] of cases) {
    const { endpoint, planId, lastUpdated, distributor, offerType, basis } = pin
    const { capture } = rows.find(
      (r) => r.capture.endpoint === endpoint && r.capture.listing.planId === planId,
    )
    const scope = { endpoint, planId, lastUpdated, distributor, postcode }
    const run = async (time = at) =>
      (await managedRegion(root, { scope, date: '2027-01-12' }, time)).report
    const collect = async (raw) =>
      refresh({
        root,
        endpoints: [endpoint],
        force: true,
        delayMs: 0,
        now: () => new Date(at),
        reader: async (spec) =>
          spec.version === 3
            ? raw
            : Buffer.from(
                JSON.stringify({
                  data: { plans: [capture.listing] },
                  meta: { totalPages: 1, totalRecords: 1 },
                }),
              ),
      })
    await collect(capture.raw)
    const before = await run()
    assert.equal(before.status, 'unreviewed')
    const source = detailRequest(endpoint, planId).url
    await record(root, {
      ...before.current,
      action: 'approve',
      id: field,
      actor: 'exercise',
      at,
      expires,
      supersedes: null,
      proposal: 'Replay ' + field,
      reason: 'Exercise the P9 review in audit/discovery/regional.md',
      citations: [
        {
          sha256: pin.sha256,
          source,
          locator: '/data/electricityContract/timeZone',
          quote: pin.listedClock,
        },
      ],
      field,
      slot: basis,
      offerType,
      value,
    })
    const after = await run()
    assert.equal(after.status, 'retained')
    assert.equal(after.day.charging.permission, 'unknown')
    assert.equal(after.price, null)
    assert.equal(after.day.charging.physicalInputKWh, '3.9')
    assert.equal(after.day.charging.assumedDailyKWh, field === 'claim' ? null : 24)
    assert.equal(after.day.status, field === 'claim' ? 'physical-only' : 'indicative')
    assert.equal(replay(root, at).credits.length, 0)
    const updated = JSON.parse(capture.raw)
    const periods = updated.data.electricityContract.tariffPeriod.reverse()
    const send = () => collect(Buffer.from(JSON.stringify(updated)))
    periods[0].timeOfUseRates.reverse()
    periods[0].dailySupplyCharge = '2'
    await send()
    assert.equal((await run()).status, 'retained')
    const tier = periods[0].timeOfUseRates.find((b) => b.rates[0].volume === 24).rates[0]
    tier.unitPrice = '0.02'
    await send()
    assert.equal((await run()).status, 'conflict')
    tier.measureUnit = 'MJ'
    await send()
    assert.equal((await run()).status, 'held')
    assert.equal((await run(expires)).status, 'unreviewed')
    console.log(field, after.day.status, 'refresh, conflict, hold and expiry passed')
  }
} finally {
  rmSync(root, { recursive: true, force: true })
}
