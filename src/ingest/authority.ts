import { instant } from '../home/catalogue.ts'
import { sameScope, type Scope } from './credits.ts'

type Action = { id: string; at: string } & (
  | { action: 'approve'; scope: Scope; field: string; expires: string; supersedes: string | null }
  | { action: 'reject' }
  | { action: 'revoke'; decision: string }
)

/**
 * Replay in recorded order. Each approval owns one exact field until exclusive
 * expiry or explicit removal. Supersession permanently closes the earlier grant.
 */
export function activeAt<T extends Action>(events: readonly T[], at: string) {
  const cutoff = Date.parse(instant.parse(at))
  const seen = new Set<string>()
  let last = -Infinity
  let active: (T & { action: 'approve' })[] = []
  for (const event of events) {
    const time = Date.parse(instant.parse(event.at))
    if (time < last || seen.has(event.id)) throw Error('Unordered or duplicate decision')
    last = time
    seen.add(event.id)
    if (time > cutoff || event.action === 'reject') continue
    active = active.filter((a) => Date.parse(a.expires) > time)
    if (event.action === 'revoke') {
      if (!active.some((a) => a.id === event.decision)) throw Error('Inactive decision')
      active = active.filter((a) => a.id !== event.decision)
      continue
    }
    if (Date.parse(instant.parse(event.expires)) <= time) throw Error('Invalid expiry')
    const prior = active.find((a) => a.field === event.field && sameScope(a.scope, event.scope))
    if (prior && event.supersedes === null) throw Error('Overlapping approvals')
    if ((prior?.id ?? null) !== event.supersedes) throw Error('Invalid supersession')
    active = active.filter((a) => a !== prior)
    active.push(event as T & { action: 'approve' })
  }
  return active.filter((a) => Date.parse(a.expires) > cutoff)
}
