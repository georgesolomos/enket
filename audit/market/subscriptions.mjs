// Offline triage only. Inspect the matched contracts before classifying them.
// Keep revisions outside the comparison date separate from current offers.
import assert from 'node:assert/strict'
import { inventory } from './replay.mjs'
import { detailRequest } from '../../src/ingest/source.ts'
import { exactDetail } from './inventory.ts'

const { rows, failed, read } = await inventory(process.argv[2])
assert.deepEqual(failed, [])
for (const { endpoint, plan, sha, status, error } of rows) {
  assert.equal(error, undefined)
  const { raw } = read(detailRequest(endpoint, plan.planId))
  const detail = exactDetail(plan, raw)
  const contract = detail.electricityContract
  const membership = contract.fees?.filter((fee) => fee.type === 'MEMBERSHIP') ?? []
  const rates = contract.tariffPeriod.flatMap((period) =>
    [period.singleRate, ...(period.timeOfUseRates ?? [])].flatMap((b) => b?.rates ?? []),
  )
  const zero = rates.length > 0 && rates.every((r) => /^0+(\.0+)?$/.test(r.unitPrice))
  const signals = [
    /subscri|set (?:and|&) forget|energy (?:bundle|pack)|unlimited electricity/i,
    /allowance|fair use|included energy|kwh per month|(?:monthly|weekly) fee/i,
    /wholesale/i,
    /membership/i,
  ]
  const text = JSON.stringify(detail)
  const matches = signals.map((pattern) => pattern.exec(text)?.[0] ?? null)
  const { planId, displayName } = detail
  console.log(
    JSON.stringify({ endpoint, planId, displayName, sha, status, zero, membership, matches }),
  )
}
