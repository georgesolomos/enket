import type { Model } from '../model.ts'

// Keep the prototype's limits. The full worker order uses exact annual
// amounts before rounding and is independent of the table's column sort.
const maximumPlans = 12
const perRetailer = 2

type Candidates = Pick<Model['comparison'], 'comparableKeys' | 'summerPick' | 'winterPick'>
type Offer = {
  facts: { endpoint: string }
  summer?: { effort: string[] } | undefined
  winter?: { effort: string[] } | undefined
}

/** Pick the cheapest annual and seasonal options, then cover different
 * actions the home actually uses. Fill remaining places by annual cost.
 * Only comparable keys enter. A missing price never counts as a cheap plan. */
export function suggestions(
  { comparableKeys, summerPick, winterPick }: Candidates,
  versions: Record<string, Offer>,
) {
  const chosen = new Set<string>()
  const counts = new Map<string, number>()
  const actions = new Set<string>()

  function include(key: string | null | undefined, different = false) {
    if (!key || chosen.has(key) || chosen.size >= maximumPlans) return
    const row = versions[key]!
    const retailer = row.facts.endpoint
    const count = counts.get(retailer) ?? 0
    if (count >= perRetailer) return
    const effort = [...(row.summer?.effort ?? []), ...(row.winter?.effort ?? [])]
    if (!effort.length) effort.push('no-timer')
    if (different && effort.every((action) => actions.has(action))) return
    for (const action of effort) actions.add(action)
    counts.set(retailer, count + 1)
    chosen.add(key)
  }

  include(comparableKeys[0])
  include(summerPick)
  include(winterPick)
  for (const key of comparableKeys) include(key, true)
  for (const key of comparableKeys) {
    if (chosen.size === maximumPlans) break
    include(key)
  }
  return chosen
}

export function needsSuggestions(total: number) {
  return total > maximumPlans
}
