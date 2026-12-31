import {
  householdPeriods,
  householdSchedule,
  request,
  type Query,
} from '../../src/national/request.ts'
import {
  resolveDays,
  type Interval,
  type Period,
  type Schedule,
} from '../../src/national/schedule.ts'
import type { Row } from '../model.ts'
import type { PriceBand } from './prices.ts'

export type HouseholdRates = NonNullable<Query['manual']>
export type Supply = Pick<HouseholdRates, 'postcode' | 'distributor'> & { solar: boolean }
export type Reference = string | HouseholdRates | null
export type Side = 'buy' | 'sell'
export type DraftPeriod = {
  from: string
  until: string
  days: Period['days']
  price: string
  limit: string
  first: string
  excess: string
}
export type Draft = Record<'name' | 'supplyAUD' | 'usageAUDPerKWh' | 'directAUDPerKWh', string> &
  Record<Side, DraftPeriod[]>
type CataloguePlan = Pick<Row, 'label' | 'status' | 'facts'>
const manual = request.shape.manual.unwrap()
export const days = { daily: 'Every day', weekdays: 'Weekdays', weekends: 'Weekends' }
export const week = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const sides = ['buy', 'sell'] as const
export const limits = {
  standard: 'Standard rate',
  uncapped: 'No cap',
  limited: 'First kWh, then another rate',
}
export const title = { buy: 'Buy', sell: 'Sell' }

export function sameSupply(a: Pick<Supply, 'postcode' | 'distributor'>, b: Supply) {
  return a.postcode === b.postcode && a.distributor === b.distributor
}
export function newPeriod(p?: Period): DraftPeriod {
  const tier = p?.allowance
  const cap = tier && tier !== 'uncapped' ? tier : null
  let limit = 'standard'
  if (cap) limit = 'limited'
  if (tier === 'uncapped') limit = 'uncapped'
  return {
    from: p?.from ?? '',
    until: p?.until ?? '',
    days: p?.days ?? 'daily',
    price: p?.price ?? '',
    limit,
    first: cap ? String(cap.firstKWh) : '',
    excess: cap?.excess ?? '',
  }
}
// Selected legacy hours do not establish an all-day default.
function compatible({ facts: f, status, label }: CataloguePlan) {
  if (status === 'review-inactive' || f.kind !== 'recurring' || !f.schedule) return
  const { buy, sell, stored, clock } = f.schedule
  if (
    f.purchaseGST !== 'included' ||
    f.controlledLoad ||
    f.reward ||
    f.payment ||
    stored ||
    clock !== 'LOCAL'
  )
    return
  if (f.creditDates !== 'revision' && (sell.periods.length || sell.default !== null)) return
  return manual.safeParse({
    name: label,
    postcode: f.postcode,
    distributor: f.distributor,
    supplyAUD: f.supplyAUD,
    usageAUDPerKWh: buy.default,
    directAUDPerKWh: sell.default ?? undefined,
    periods: { buy: buy.periods, sell: sell.periods },
  }).data
}
export function rateDraft(supply: Supply, source?: HouseholdRates | CataloguePlan): Draft {
  const blank = {
    name: 'My plan',
    supplyAUD: '',
    usageAUDPerKWh: '',
    directAUDPerKWh: '',
    buy: [],
    sell: [],
  }
  if (!source) return blank
  const catalogue = 'facts' in source
  const m = catalogue ? compatible(source) : source
  if (!m || !sameSupply(m, supply)) return blank
  const periods = householdPeriods(m)
  const keep = supply.solar || !catalogue
  return {
    name: m.name,
    supplyAUD: m.supplyAUD,
    usageAUDPerKWh: m.usageAUDPerKWh,
    directAUDPerKWh: keep ? (m.directAUDPerKWh ?? '') : '',
    buy: periods.buy.map(newPeriod),
    sell: keep ? periods.sell.map(newPeriod) : [],
  }
}
function rule(row: DraftPeriod) {
  const { from, until, days, price, limit, first, excess } = row
  const p = { from, until, days, price: price.trim() }
  if (limit === 'limited')
    return {
      ...p,
      allowance: {
        firstKWh: /^\d+(\.\d{1,2})?$/.test(first.trim()) ? Number(first) : 0,
        excess: excess.trim(),
      },
    }
  if (limit === 'uncapped' && price.trim() && Number(price) === 0)
    return { ...p, allowance: 'uncapped' }
  return p
}
export function householdRates(draft: Draft, supply: Supply) {
  return manual.safeParse({
    postcode: supply.postcode,
    distributor: supply.distributor,
    name: draft.name.trim(),
    supplyAUD: draft.supplyAUD.trim(),
    usageAUDPerKWh: draft.usageAUDPerKWh.trim(),
    directAUDPerKWh: draft.directAUDPerKWh.trim() || undefined,
    periods: { buy: draft.buy.map(rule), sell: draft.sell.map(rule) },
  })
}
export type PeriodIssue = {
  field: 'from' | 'until' | 'price' | 'limit' | 'first' | 'excess'
  message: string
}
export function rowError(
  result: ReturnType<typeof householdRates>,
  side: Side,
  i: number,
): PeriodIssue | undefined {
  const issue = result.error?.issues.find(
    (x) => x.path[1] === side && (x.path[2] === i || x.path[2] === undefined),
  )
  if (!issue) return
  if (issue.message.includes('Overlapping'))
    return {
      field: 'from',
      message: 'These hours overlap another period. Check the days and overnight times.',
    }
  if (issue.message.includes('different times'))
    return { field: 'until', message: 'From and Until must be different.' }
  if (issue.code === 'too_big' && issue.path.length === 2)
    return { field: 'from', message: 'Use up to 64 periods per direction.' }
  switch (issue.path.at(-1)) {
    case 'until':
      return { field: 'until', message: 'Enter the end time.' }
    case 'allowance':
      return {
        field: 'limit',
        message: 'Choose No cap or enter the allowance and excess price for free hours.',
      }
    case 'firstKWh':
      return {
        field: 'first',
        message: 'Enter more than zero and up to 10,000 kWh with at most two decimal places.',
      }
    case 'excess':
      return { field: 'excess', message: 'Enter a non-negative excess rate in cents per kWh.' }
    case 'price':
      return { field: 'price', message: 'Enter a non-negative rate in cents per kWh.' }
    default:
      return { field: 'from', message: 'Enter the start time.' }
  }
}
export function describePeriod(p: Period) {
  const cap = p.allowance
  const message =
    days[p.days] +
    ' ' +
    p.from +
    '–' +
    p.until +
    (p.from > p.until ? ' next day' : '') +
    ' · $' +
    p.price +
    '/kWh'
  if (cap === 'uncapped') return message + ' · No cap'
  if (!cap) return message
  return message + ' for ' + cap.firstKWh + ' kWh, then $' + cap.excess + '/kWh'
}
// Bill rules are local and non-seasonal. This ordinary week includes
// Friday carry, Saturday, and Sunday without a daylight-saving transition.
export function preview(m: HouseholdRates, solar: boolean, index: number, zone: string) {
  const s = householdSchedule(m)
  const date = '2027-01-' + String(4 + index).padStart(2, '0')
  return priceBands(s, solar, date, zone)
}
function time(n: number) {
  return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
}

type PriceTrack = 'buy' | 'sell' | 'stored'

// The clock shows published terms even when the household never uses this period.
function listedBand(
  track: PriceTrack,
  row: Interval,
  direct: string | null,
  exampleDate: string | undefined,
): PriceBand {
  const { price, source: period } = row[track]
  const boost =
    track !== 'buy' && price !== null && direct !== null && Number(price) > Number(direct)
  const band: PriceBand = {
    track: track === 'buy' ? 'buy' : 'sell',
    from: time(row.from),
    until: time(row.until),
    priceAUDPerKWh: price,
    boost,
  }
  if (track === 'stored') band.stored = true
  if (exampleDate) band.exampleDate = exampleDate
  if (period?.houseOnly) band.houseOnly = true
  const tier = period?.allowance
  if (tier === 'uncapped') band.uncapped = true
  else if (tier !== undefined)
    band.tier = {
      firstKWh: tier?.firstKWh ?? null,
      excessAUDPerKWh: tier?.excess ?? null,
      shared: track === 'buy' ? !period?.houseOnly : row.sell.source === row.stored.source,
    }
  return band
}

/** Resolve each track independently. A stored credit can coincide with direct export. */
export function priceBands(s: Schedule, solar: boolean, date: string, zone: string) {
  const intervals = resolveDays(s, date, 1, zone)[0]!.intervals
  const bands: PriceBand[] = []
  for (const track of ['buy', 'sell', 'stored'] as const) {
    const terms = s[track]
    if (!terms || (track !== 'buy' && !solar)) continue
    const varies = s.clock !== 'LOCAL' || terms.periods.some((p) => p.days !== 'daily' || p.season)
    let previous: Period | null | undefined
    for (const row of intervals) {
      const { price, source } = row[track]
      if (track === 'stored' && !source && price === null) {
        previous = undefined
        continue
      }
      if (previous === source) {
        bands.at(-1)!.until = time(row.until)
        continue
      }
      previous = source
      bands.push(listedBand(track, row, s.sell.default, varies ? date : undefined))
    }
  }
  return bands
}
