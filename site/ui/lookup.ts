import { publicPlanId } from './plan-link.ts'
import { retailerName, tidyName } from './names.ts'
import { amount } from '../format.ts'
import { inclusive } from './prices.ts'
import type { Row } from '../model.ts'

type Searchable = { label: string; facts: Pick<Row['facts'], 'endpoint' | 'planId'> }

/** A seller can be listed as one word or with hyphens. Preserve punctuation
 * in IDs, and never use this partial listing search to pin a reference. */
export function listingMatches(
  listing: { endpoint: string; name: string; planId: string },
  query: string,
) {
  const text = tidyName(query).toLowerCase()
  const seller = text.replace(/[\s-]+/g, '')
  return (
    tidyName(listing.name).toLowerCase().includes(text) ||
    publicPlanId(listing.planId)?.toLowerCase().includes(text) ||
    retailerName(listing.endpoint).toLowerCase().includes(text) ||
    listing.endpoint.toLowerCase().includes(text) ||
    (!!seller &&
      listing.endpoint
        .toLowerCase()
        .replace(/[\s-]+/g, '')
        .includes(seller))
  )
}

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
      (method === 'id'
        ? publicPlanId(facts.planId) === text
        : tidyName(label).toLowerCase().includes(tidyName(text).toLowerCase())),
  )
}

/** Include GST before rounding the daily charge. */
export function supplyLabel(plan: Row['facts'], compact = false) {
  const changes = plan.kind === 'recurring' && plan.automatic?.changes
  if (changes) {
    const first = changes[0]!
    if (changes.length !== 1 || first.from !== '01-01' || first.through !== '12-31')
      return compact ? 'varies' : 'Daily charge varies'
    return amount(inclusive(first.price, plan.purchaseGST), '/day')
  }
  if (plan.kind === 'recurring' && plan.supplyAUD !== null) {
    return amount(inclusive(plan.supplyAUD, plan.purchaseGST), '/day')
  }
  if (plan.kind === 'strategy' && plan.rates) {
    const option = plan.rates.nightOption
    return (
      amount(plan.rates.dailyAUD, '/day') +
      (option?.kind === 'included' ? ' plus ' + amount(option.dailyFeeAUD, '/day') : '')
    )
  }
  return compact ? 'unknown' : 'Daily charge unknown'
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
