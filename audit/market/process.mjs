// Offline only. Preserve every current ID, including missing details and
// partial collections. A draft is never an independently reviewed edition.
import { readFileSync } from 'node:fs'
import { structureOf, changesSince, componentGaps } from './monitor.ts'
import { processingChanges } from './processing-changes.ts'
import { processPlan } from '../../src/ingest/automatic.ts'
import { detailRequest } from '../../src/ingest/source.ts'
import { exactDetail } from './inventory.ts'
import { inventory } from './replay.mjs'

const compareText = (a, b) => (a === b ? 0 : a < b ? -1 : 1)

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
    return {
      ...identity,
      observedAt: entry.time,
      ...terms,
      name: detail.displayName,
      effectiveFrom: plan.effectiveFrom,
      effectiveTo: plan.effectiveTo ?? null,
      controlledLoad: detail.electricityContract.controlledLoad !== undefined,
      offerType: type,
      structure: structureOf(detail),
      gaps: componentGaps(terms.compiled),
    }
  })
  // Concurrent collection can finish retailers in a different order.
  records.sort((a, b) => compareText(a.endpoint, b.endpoint) || compareText(a.planId, b.planId))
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
    structures: new Set(drafts.map((r) => r.structure)).size,
    compiledPurchases: drafts.filter((r) => r.compiled.purchase).length,
    compiledCredits: drafts.filter((r) => r.compiled.credit).length,
    componentGaps: count('gaps'),
    purchases: drafts.filter((r) => r.purchase).length,
    withDirectCredit: drafts.filter((r) => r.purchase && r.direct).length,
    generalOnSeparatePlans: drafts.filter((r) => r.general).length,
    controlledRates: drafts.reduce(
      (n, r) => n + (r.controlled?.filter((b) => b.rate).length ?? 0),
      0,
    ),
    engine: count('engine'),
    evidence: count('evidence'),
  }
  return { summary, records }
}

export async function processingReport(capture, previous) {
  const { summary, records } = await processMarket(capture)
  if (previous && !summary.failed.length && !summary.missingDetails) {
    const [header, ...rows] = readFileSync(previous, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
    summary.dependencies = changesSince(rows, records)
    summary.changes = processingChanges({ header, rows }, { header: summary, rows: records })
  }
  const lines = [summary, ...records].map((row) => JSON.stringify(row))
  return { summary, text: lines.join('\n') + '\n' }
}

if (import.meta.main) {
  const report = await processingReport(process.argv[2], process.argv[3])
  process.stdout.write(report.text)
}
