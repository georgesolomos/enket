import { displayAUD, priceUnits, scale } from '../../src/billing/money.ts'
import type { Day, Model, Row } from '../model.ts'
import { describeCost } from './costs.ts'

type Recurring = Extract<Row['facts'], { kind: 'recurring' }>
export type DetailHome = Pick<
  Model['assumptions'],
  | 'solar'
  | 'battery'
  | 'usableKWh'
  | 'inverterKW'
  | 'exportLimitKW'
  | 'reserveKWh'
  | 'efficiencyEachWay'
  | 'importLimitKW'
  | 'zone'
  | 'rewardPercent'
>

/** Supply is listed before discounts. Match the tax basis of the worker's
 * purchase line for display only. Never add the rounded lines to find a net. */
export function dailySupply({
  supplyAUD,
  purchaseGST,
}: Pick<Recurring, 'supplyAUD' | 'purchaseGST'>) {
  if (supplyAUD === null) return 'Unknown'
  if (purchaseGST === 'included') return lineAmount(supplyAUD, 'charge')
  const units = priceUnits(supplyAUD)
  if (units === null) return 'Unknown'
  if (units > 0n && units * 11n * 100n < scale * 10n) return 'Under 1¢'
  return '$' + displayAUD(units * 11n, scale * 10n, 2)
}

/** Daily components arrive as unsigned AUD. Mark deductions once, including tiny credits. */
export function lineAmount(value: string | null, kind: 'credit' | 'charge') {
  if (value === null) return 'Unknown'
  const cost = describeCost({
    status: 'indicative',
    value: kind === 'credit' ? '-' + value : value,
  })
  if (cost.kind === 'missing') return 'Unknown'
  if (cost.kind === 'credit' && cost.subCent) return 'Under 1¢ credit'
  return cost.text
}

export function dayTotal(day: Day) {
  const net = describeCost(day.netAUD)
  if (net.kind === 'missing') return 'Unavailable'
  return net.kind === 'credit' ? net.text + ' credit' : net.text
}

export type PlanGuide = {
  feature: string
  condition: string
  household: { label: string; value: string }[]
  /** Only when the retailer can resolve a specific gap that affects this home. */
  question?: string
  routines?:
    | { routine: string; value: string; kind: 'credit' | 'cost'; action: string }[]
    | undefined
}

/** Keep an optional programme distinct from a required action. Silence in
 * the listing gives no evidence that the household retains sole control. */
export function participation(status: Row['facts']['vpp']) {
  switch (status) {
    case 'required':
      return 'Required'
    case 'assumed-required':
      return 'May be required'
    case 'optional':
      return 'Optional'
    default:
      return 'Not stated'
  }
}

/** Show the offer's local start and end dates, including midnight in a
 * different UTC day. Review timestamps use the same clock. */
export function planDate(value: string, zone: DetailHome['zone']) {
  return (
    new Intl.DateTimeFormat('en-AU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: zone ?? 'UTC',
    }).format(new Date(value)) + (zone ? '' : ' UTC')
  )
}
