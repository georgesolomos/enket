import type { Model, Row } from '../model.ts'
import { amount, words, list } from '../format.ts'
import { versionDates } from './lookup.ts'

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
  return {
    effort: list(steps),
    checkSale: actions.has('stored-sale'),
  }
}

/** Distinguish duplicate plan names with the same revision dates as the current-plan dialog. */
export function planName(
  model: Pick<Model, 'versions'> & { assumptions: Pick<Model['assumptions'], 'zone'> },
  row: Row,
) {
  const name = row.facts.name
  const matches = Object.values(model.versions).filter((other) => other.facts.name === name)
  if (matches.length < 2) return name
  const dates = versionDates(matches, model.assumptions.zone)
  const { endpoint, planId, key } = row.facts
  return [endpoint, name, planId, dates.get(key)].join(' · ')
}

/** Describe the specified alternative against the household's exact plan or
 * entered rates. Seasonal figures cover the whole season, not a typical day. */
export function savingsSummary(model: Model, row: Row, checkedSaleKey?: string) {
  const ref = model.reference
  if (!ref) return null
  const saving = savingFor(ref, row)
  if (saving.kind === 'current') return null
  const current = model.versions[ref.key]
  let source = 'your current plan'
  if (ref.key === 'household') source = 'your household rates'
  if (current) source = planName(model, current)
  const { effort, checkSale } = routine(row)
  const plan = planName(model, row)
  const saleChecks = []
  // Avoid repeating a rate question only for the exact version already named.
  if (checkSale && row.facts.key !== checkedSaleKey) saleChecks.push(plan)
  if (current && current.facts.key !== checkedSaleKey && routine(current).checkSale)
    saleChecks.push(source)
  return {
    source,
    plan,
    saving,
    effort,
    threshold: amount(String(model.comparison.closeThresholdAUD)),
    saleCheck: saleChecks.join(' and '),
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
