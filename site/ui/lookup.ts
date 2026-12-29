import type { Row } from '../html.ts'

type Searchable = { label: string; facts: Pick<Row['facts'], 'endpoint' | 'planId'> }

/** Search the full local catalogue, including filtered and closed versions. */
export function matches<T extends Searchable>(
  versions: readonly T[],
  retailer: string,
  method: 'name' | 'id',
  query: string,
) {
  const text = query.trim()
  if (!retailer || (method === 'id' && !text)) return []
  return versions.filter(
    ({ label, facts }) =>
      facts.endpoint === retailer &&
      (method === 'id' ? facts.planId === text : label.toLowerCase().includes(text.toLowerCase())),
  )
}

/** Show the listed supply price at its original precision and tax basis. */
export function supplyLabel(plan: Row['facts']) {
  if (plan.kind === 'recurring' && plan.supplyAUD !== null) {
    const tax = plan.purchaseGST === 'included' ? 'incl. GST' : 'plus GST'
    return `$${plan.supplyAUD}/day ${tax}`
  }
  if (plan.kind === 'strategy' && plan.rates) return `$${plan.rates.dailyAUD}/day incl. GST`
  return 'Daily charge unknown'
}

type DatedPlan = {
  facts: Pick<Row['facts'], 'key' | 'endpoint' | 'planId' | 'effectiveFrom' | 'lastUpdated'>
}

/** Use the supply's calendar. When the same bill ID starts twice on that day,
 * keep the source update timestamp that distinguishes the local revisions. */
export function versionDates(rows: readonly DatedPlan[], zone: string | null) {
  const format = new Intl.DateTimeFormat('en-AU', {
    timeZone: zone ?? 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  const groups = new Map<string, DatedPlan['facts'][]>()
  const dates = new Map<string, string>()
  for (const { facts } of rows) {
    const start = format.format(Date.parse(facts.effectiveFrom)) + (zone ? '' : ' UTC')
    dates.set(facts.key, start)
    const id = JSON.stringify([facts.endpoint, facts.planId, start])
    const group = groups.get(id) ?? []
    group.push(facts)
    groups.set(id, group)
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue
    for (const { key, lastUpdated } of group) {
      const version = lastUpdated ? 'Updated ' + lastUpdated : 'Manual listing'
      dates.set(key, dates.get(key) + ' · ' + version)
    }
  }
  return dates
}
