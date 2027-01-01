import { keyInput, type Projection } from '../national/regions.ts'
import { canonical, hash } from './store.ts'

/** Compact a validated, ungrouped projection. Compare all source and
 * decision fields. Never widen a scope from a name or network match. */
export function shareTerms(p: Projection): Projection {
  if (p.shared) throw Error('Already grouped')
  const unique = new Map<string, { row: Projection['rows'][number]; codes: string[] }>()
  for (const row of p.rows) {
    const { key, postcode, ...terms } = row
    if (hash(keyInput(row, postcode)) !== key) throw Error('Changed source key')
    const id = canonical(terms)
    const prior = unique.get(id)
    if (prior) prior.codes.push(postcode)
    else unique.set(id, { row, codes: [] })
  }
  const rows = []
  const groups = new Map<string, { postcodes: string[]; keys: string[] }>()
  for (const { row, codes } of unique.values()) {
    rows.push(row)
    if (!codes.length) continue
    const id = codes.sort().join(',')
    const group = groups.get(id) ?? { postcodes: codes, keys: [] }
    group.keys.push(row.key)
    groups.set(id, group)
  }
  return { ...p, rows, ...(groups.size && { shared: [...groups.values()] }) }
}
