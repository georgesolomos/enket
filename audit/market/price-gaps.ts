import { investigation } from './monitor.ts'

// The private ledger combines access blocks and annual holds. Equipment
// alone says nothing about missing tariff evidence. Keep coincident holds.
const access = new Set([
  'solar',
  'battery',
  'no-solar',
  'grid-charging',
  'stored-sales',
  'restricted sign-up',
  'closed',
  'disputed',
  'vpp',
  'retailerControl',
  'gridCharging',
  'storedSales',
])

export function priceGaps(reasons: string[]) {
  const restricted = reasons.some((reason) => access.has(reason))
  const gaps = reasons.filter(
    (reason) => !access.has(reason) && reason !== 'example-only' && reason !== 'equipment',
  )
  return { restricted, gaps }
}

export function reviewQueue(reason: string) {
  if (reason.includes('wholesale')) return 'deferred wholesale'
  return investigation(reason).work === 'engine' ? 'unsupported calculation' : 'missing evidence'
}

type Scope = {
  revision: string
  distributor: string
  circuit: boolean
  codes: string[]
  restricted: boolean
  gaps: string[]
}

export function priceReview(rows: Scope[], annual: Set<string>) {
  const reasons = new Map<string, Scope[]>()
  for (const row of rows)
    for (const reason of row.gaps) {
      const group = reasons.get(reason) ?? []
      group.push(row)
      reasons.set(reason, group)
    }
  return [...reasons]
    .map(([reason, affected]) => {
      const supplies = new Set<string>()
      const restricted = new Set<string>()
      const open = new Set<string>()
      const first = new Set<string>()
      for (const row of affected)
        for (const code of row.codes) {
          const supply = JSON.stringify([row.distributor, code, row.circuit])
          supplies.add(supply)
          if (row.restricted) restricted.add(supply)
          else {
            open.add(supply)
            if (!annual.has(supply)) first.add(supply)
          }
        }
      return {
        reason,
        queue: reviewQueue(reason),
        revisions: new Set(affected.map((row) => row.revision)).size,
        supplies: supplies.size,
        restricted: restricted.size,
        open: open.size,
        first: first.size,
        affected: affected.map(({ gaps: _gaps, ...scope }) => scope),
      }
    })
    .sort((a, b) => b.first - a.first || b.open - a.open)
}
