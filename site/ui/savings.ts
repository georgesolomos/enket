import { realPlans } from '../catalogue.js'
import { versionDates } from './lookup.ts'
import { publicPlanId } from './plan-link.ts'
import { friendlyName, tariffLabel, withRetailer } from './names.ts'
import type { Model, Row } from '../model.ts'
import { amount, words, list } from '../format.ts'

type Reference = NonNullable<Model['reference']>
type Gap = Extract<Reference, { status: 'indicative' }>['differences'][string]
type Alternative = Pick<Row, 'annualAUD' | 'blocks' | 'visible'> & { facts: { key: string } }

/** A positive current-minus-alternative gap is a saving. The worker can
 * identify a winner even when its decimal AUD string has rounded to zero. */
export function describeDifference(gap: Gap['summer'], key: string) {
  if (gap.tie) return 'Same cost'
  const value = gap.differenceAUD.replace('-', '')
  const price = Number(value) < 0.01 ? 'Under 1¢' : amount(value)
  return price + (gap.cheaperKey === key ? ' less' : ' more')
}

function unavailable(row: Alternative) {
  if (!row.visible) return 'Outside filters'
  if (row.blocks.includes('closed')) return 'Closed to new customers'
  if (row.blocks.includes('disputed')) return 'Enrolment disputed'
  if (row.annualAUD.status === 'held') return words(row.annualAUD.reasons)
  return words(row.blocks) || 'No comparable yearly estimate'
}

/** Use only a difference for the exact version. Never compare rounded costs,
 * the current row itself, or an offer the worker omitted from this comparison. */
export function savingFor(reference: Reference, row: Alternative) {
  const key = row.facts.key
  if (key === reference.key) return { kind: 'current', text: 'Current plan' } as const
  if (reference.status === 'held') return { kind: 'held', text: words(reference.reasons) } as const
  const gap = reference.differences[key]
  if (!gap) return { kind: 'held', text: unavailable(row) } as const
  let kind: 'tie' | 'less' | 'more' = 'tie'
  if (!gap.tie) kind = gap.cheaperKey === key ? 'less' : 'more'
  return {
    kind,
    text: describeDifference(gap, key),
    close: !gap.tie && gap.close,
    summer: describeDifference(gap.summer, key),
    winter: describeDifference(gap.winter, key),
    reversal: gap.seasonalTradeOff,
  }
}
export type Saving = ReturnType<typeof savingFor>

function routine(row: Row) {
  const actions = new Set([...(row.summer?.effort ?? []), ...(row.winter?.effort ?? [])])
  const steps = []
  if (actions.has('free-refill')) steps.push('charge during free hours')
  if (actions.has('paid-refill')) steps.push('schedule paid top-ups')
  if (actions.has('stored-sale')) steps.push('sell stored solar')
  if (actions.has('avoid-evening-imports')) steps.push('avoid evening imports')
  return list(steps)
}

function identifyListings(
  rows: Row[],
  label: string,
  names: Map<string, string>,
  zone: string | null,
) {
  const ids = Map.groupBy(rows, ({ facts }) => publicPlanId(facts.planId))
  for (const [id, group] of ids) {
    const title = ids.size > 1 && id ? label + ' · ' + id : label
    const dates = group.length > 1 ? versionDates(group, zone) : undefined
    for (const { facts } of group) {
      names.set(facts.key, dates ? title + ' · ' + dates.get(facts.key) : title)
    }
  }
}

function identifyTariffs(
  offers: Row[],
  title: string,
  names: Map<string, string>,
  zone: string | null,
) {
  const tariffs = Map.groupBy(offers, ({ facts }) => tariffLabel(facts))
  for (const [tariff, plans] of tariffs) {
    const label = tariffs.size > 1 && tariff ? title + ' · ' + tariff : title
    if (plans.length === 1) {
      names.set(plans[0]!.facts.key, label)
      continue
    }
    identifyListings(plans, label, names, zone)
  }
}

// Give identical titles stable labels within this catalogue, independent
// of price order, filtering, and the order in which plans were starred.
function displayNames(rows: Row[], zone: string | null) {
  const groups = Map.groupBy(rows, (row) => friendlyName(row.facts))
  const names = new Map<string, string>()
  for (const [name, group] of groups) {
    if (group.length === 1) {
      const { facts } = group[0]!
      if (realPlans) names.set(facts.key, withRetailer(name, facts.endpoint))
      continue
    }
    const variants = Map.groupBy(group, ({ facts }) => {
      const title = withRetailer(name, facts.endpoint)
      return facts.controlledLoad ? title + ' · Controlled load' : title
    })
    for (const [title, offers] of variants) {
      identifyTariffs(offers, title, names, zone)
    }
  }
  return (row: Row) => names.get(row.facts.key) ?? friendlyName(row.facts)
}

type NamedPlans = Pick<Model, 'versions'> & { assumptions: { zone: string | null } }

export function nameIndex(model: NamedPlans) {
  return displayNames(Object.values(model.versions), model.assumptions.zone)
}

export function planName(model: NamedPlans, row: Row) {
  const name = friendlyName(row.facts)
  const matches = Object.values(model.versions).filter(
    (other) => friendlyName(other.facts) === name,
  )
  return displayNames(matches, model.assumptions.zone)(row)
}

/** Describe the specified alternative against the household's exact plan or
 * entered rates. Seasonal figures cover the whole season, not a typical day. */
export function savingsSummary(model: Model, row: Row) {
  const ref = model.reference
  if (!ref) return null
  const saving = savingFor(ref, row)
  if (saving.kind === 'current') return null
  const current = model.versions[ref.key]
  let source = 'your current plan'
  if (ref.key === 'household') source = 'your household rates'
  if (current) source = planName(model, current)
  return {
    source,
    plan: planName(model, row),
    saving,
    effort: routine(row),
    currentSale:
      current?.summer?.effort.includes('stored-sale') ||
      current?.winter?.effort.includes('stored-sale'),
    threshold: amount(String(model.comparison.closeThresholdAUD)),
  }
}

/** Use the exact winner's difference for a whole period, even if the daily display ties. */
export function pickSaving(
  reference: Model['reference'],
  key: string,
  period: 'annual' | 'summer' | 'winter',
) {
  if (reference?.status !== 'indicative') return
  if (key === reference.key) return 'Current plan'
  const year = reference.differences[key]
  if (!year) return
  const gap = period === 'annual' ? year : year[period]
  const text = describeDifference(gap, key)
  if (gap.tie || gap.cheaperKey !== key) return text
  return 'Save ' + text.replace(/ less$/, '')
}
