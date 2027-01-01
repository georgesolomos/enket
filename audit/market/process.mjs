// Offline only. Preserve every current ID, including missing details and
// partial collections. A draft is never an independently reviewed edition.
import { processPlan } from '../../src/ingest/automatic.ts'
import { detailRequest } from '../../src/ingest/source.ts'
import { exactDetail } from './inventory.ts'
import { inventory } from './replay.mjs'

export async function processMarket(capture) {
  const { at, rows, failed, read } = await inventory(capture)
  const current = rows.filter((r) => r.status === 'current')
  const records = current.map(({ endpoint, plan, codes, networks, sha, error }) => {
    const { planId, lastUpdated, type } = plan
    const identity = { endpoint, planId, lastUpdated, sha256: sha, type, codes, networks }
    if (error) return { ...identity, error }
    const { raw, entry } = read(detailRequest(endpoint, planId))
    const detail = exactDetail(plan, raw)
    const terms = processPlan(detail)
    return { ...identity, observedAt: entry.time, ...terms }
  })
  const drafts = records.filter((r) => !r.error)
  const count = (key) => {
    const groups = Object.groupBy(
      drafts.flatMap((r) => r[key]),
      (reason) => reason,
    )
    return Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length]))
  }
  const summary = {
    capture,
    at,
    failed,
    current: current.length,
    missingDetails: current.length - drafts.length,
    purchases: drafts.filter((r) => r.purchase).length,
    withDirectCredit: drafts.filter((r) => r.purchase && r.direct).length,
    engine: count('engine'),
    evidence: count('evidence'),
  }
  return { summary, records }
}

if (import.meta.main) {
  const { summary, records } = await processMarket(process.argv[2])
  console.log(JSON.stringify(summary))
  for (const record of records) console.log(JSON.stringify(record))
}
