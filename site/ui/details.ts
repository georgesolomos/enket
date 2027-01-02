import { displayAUD, priceUnits, scale } from '../../src/billing/money.ts'
import type { Day, Model, Row } from '../model.ts'
import { planConditions } from './conditions.ts'
import { amount, energy } from '../format.ts'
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

type SaleDay = Pick<Day, 'netAUD' | 'effort' | 'storedSolarKWh'>

function dailySale(day: SaleDay | null | undefined) {
  if (day?.netAUD.status !== 'indicative' || !day.effort.includes('stored-sale')) return
  return Number(day.storedSolarKWh) > 0 ? energy(day.storedSolarKWh) : undefined
}

/** Keep a stored sale in its season, even beside a different season's charging timer. */
export function storedSaleNote(
  { from, until }: { from: string; until: string },
  summer?: SaleDay | null,
  winter?: SaleDay | null,
) {
  const summerSale = dailySale(summer)
  const winterSale = dailySale(winter)
  if (!summerSale && !winterSale) return
  // Keep the local time range together when the note wraps.
  const hours = from + '\u2060–\u2060' + until
  if (summerSale && winterSale)
    return `Sell ${summerSale} per summer day and ${winterSale} per winter day at ${hours}.`
  const season = summerSale ? 'Summer' : 'Winter'
  return `${season} · Sell ${summerSale ?? winterSale} ${hours}.`
}

export type PlanGuide = {
  feature?: string
  condition?: string
  household: { label: string; value: string }[]
  /** Only when the retailer can resolve a specific gap that affects this home. */
  question?: string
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

/** Explain only the dates passed by this projection. The original
 * credit end is inclusive and already expressed in local calendar days. */
function rateDates(row: Row, home: DetailHome) {
  const { facts, projectedEnds } = row
  if (!projectedEnds || facts.kind !== 'recurring') return
  const notes = []
  if (projectedEnds.offer && facts.effectiveTo)
    notes.push('The offer ends on ' + planDate(facts.effectiveTo, home.zone) + '.')
  if (
    projectedEnds.credit &&
    home.solar &&
    home.exportLimitKW > 0 &&
    facts.creditDates &&
    facts.creditDates !== 'revision'
  )
    notes.push(
      'The listed export credit runs through ' +
        planDate(facts.creditDates.through + 'T00:00:00Z', home.zone) +
        '.',
    )
  return notes.length ? notes.join(' ') + ' Check what applies afterwards.' : undefined
}

export function storedCreditNote(row: Row) {
  if (
    row.annualAUD.status !== 'indicative' ||
    row.facts.kind !== 'recurring' ||
    !row.facts.schedule?.stored?.periods.length
  )
    return
  return [row.summer, row.winter].some((day) => Number(day?.storedSolarKWh) > 0)
    ? 'Includes credit for selling stored solar. Confirm permission to export.'
    : 'No stored solar sold in this estimate.'
}

/** Keep actual deadlines visible while grouping model inputs in one disclosure. */
export function detailNotes(row: Row, home: DetailHome) {
  const { terms, assumptions } = planConditions(row.facts, row.checks)
  const stored = home.battery && storedCreditNote(row)
  if (stored) assumptions.push(stored)
  const dates = rateDates(row, home)
  if (dates) {
    terms.unshift(dates)
    assumptions.unshift('We assume today’s rates continue for the full year.')
  }
  const { facts } = row
  if (facts.kind === 'recurring' && facts.reward) {
    const percent = home.rewardPercent[facts.key] ?? facts.reward.examplePercent
    assumptions.push(
      'The estimate assumes ' +
        amount(facts.reward.noEveningImportsAUD) +
        ' on ' +
        percent +
        '% of qualifying days.',
    )
  }
  return { terms, assumptions }
}
