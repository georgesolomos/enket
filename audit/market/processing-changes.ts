import { z } from 'zod'

const summary = z.object({
  capture: z.string().min(1),
  at: z.iso.datetime({ offset: true }),
  current: z.int().nonnegative(),
  failed: z.array(z.unknown()).length(0),
  missingDetails: z.literal(0),
})
const record = z.object({
  endpoint: z.string().min(1),
  planId: z.string().min(1),
  lastUpdated: z.iso.datetime({ offset: true }),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  engine: z.array(z.string()),
  evidence: z.array(z.string()),
  purchase: z.object({}).nullable(),
  direct: z.object({}).nullable(),
  general: z.object({}).nullable().optional(),
})
type Record = z.infer<typeof record>
const key = (r: Record) => JSON.stringify([r.endpoint, r.planId])

function index(report: unknown) {
  const { header, rows } = z.object({ header: summary, rows: z.array(record) }).parse(report)
  const records = new Map(rows.map((r) => [key(r), r]))
  if (records.size !== rows.length || rows.length !== header.current)
    throw Error('Incomplete processing report')
  return { header, records }
}

// This comparison diagnoses processing only. Keep disappeared IDs out of
// the alerts. Only a separate collection review can establish withdrawal.
export function processingChanges(before: unknown, after: unknown) {
  const previous = index(before)
  const current = index(after)
  if (Date.parse(previous.header.at) > Date.parse(current.header.at))
    throw Error('Reversed captures')
  const alerts = []
  for (const [id, row] of current.records) {
    const old = previous.records.get(id)
    const engine = row.engine.filter((e) => !old?.engine.includes(e))
    const evidence = row.evidence.filter((e) => !old?.evidence.includes(e))
    const lost = (['purchase', 'direct', 'general'] as const).filter((k) => old?.[k] && !row[k])
    if (!engine.length && !evidence.length && !lost.length) continue
    const sameSource = old?.sha256 === row.sha256 && old.lastUpdated === row.lastUpdated
    alerts.push({
      endpoint: row.endpoint,
      planId: row.planId,
      lastUpdated: row.lastUpdated,
      sameSource,
      engine,
      evidence,
      lost,
    })
  }
  return { previous: previous.header.capture, alerts }
}
