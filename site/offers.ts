import { offerTab } from './ui/offer-tabs.ts'
import { circuitWarning, sumoIncome, tangoMeter } from '../src/national/terms.ts'
import type { Day, Row } from './model.ts'
import { amount, energy, words, conditions } from './format.ts'
import type { DetailHome, PlanGuide } from './ui/details.ts'
import { cents, inclusive, inclusiveBands, type PriceBand } from './ui/prices.ts'
import { priceBands } from './ui/household.ts'

type Benefit = Pick<PlanGuide, 'feature' | 'condition'>
type Facts = Extract<Row['facts'], { kind: 'recurring' }>

/** Use the winter example for the clock. A listed credit can remain visible without a sale. */
export function listedPrices(
  row: Pick<Row, 'facts' | 'status' | 'timeline'>,
  home: DetailHome,
): PriceBand[] {
  const f = row.facts
  if (row.status === 'review-inactive' || f.kind !== 'recurring') return []
  const winter = row.timeline.find((t) => t.period === 'winter')
  if (f.schedule) {
    const date = winter?.date ?? row.timeline[0]?.date
    if (!date || !home.zone) return []
    const schedule = home.battery ? f.schedule : { ...f.schedule, stored: undefined }
    return inclusiveBands(priceBands(schedule, home.solar, date, home.zone), f.purchaseGST)
  }
  const bands = winter?.bands ?? []
  const buy = inclusiveBands(
    bands
      .filter((b) => b.track === 'buy' || b.action === 'paid-refill')
      .map((b) => ({ ...b, track: 'buy' })),
    f.purchaseGST,
  )
  if (!home.solar) return buy
  const direct = (from: string, until: string): PriceBand => ({
    track: 'sell',
    from,
    until,
    priceAUDPerKWh: f.directAUDPerKWh,
  })
  const sale = home.battery && f.sale
  if (!sale) return [...buy, f.directAllDay ? direct('00:00', '24:00') : direct('08:00', '16:00')]
  return [
    ...buy,
    f.directAllDay ? direct('00:00', sale.from) : direct('08:00', '16:00'),
    {
      track: 'sell',
      from: sale.from,
      until: sale.until,
      priceAUDPerKWh: sale.first,
      stored: true,
      boost: Number(sale.first) > Number(sale.tail),
      tier: { firstKWh: sale.firstKWh, excessAUDPerKWh: sale.tail, shared: false },
    },
    ...(f.directAllDay ? [direct(sale.until, '24:00')] : []),
  ]
}

// Only one repeating local window supports a fixed battery timer. A missing
// allowance differs from an explicit tier whose size is unknown.
export function storedWindow(f: Facts) {
  if (!f.creditDates) return
  if (f.sale) return f.sale
  const schedule = f.schedule
  if (!schedule?.stored || schedule.clock !== 'LOCAL' || schedule.stored.periods.length !== 1)
    return
  // With paid exports outside the window, a sale could have earned another rate.
  if (Number(schedule.stored.default) > 0) return
  const [period] = schedule.stored.periods
  if (!period?.price || period.days !== 'daily' || period.season || Number(period.price) === 0)
    return
  const tier = period.allowance
  if (tier === null) return
  const window = { from: period.from, until: period.until, first: period.price }
  if (!tier || tier === 'uncapped') return { ...window, firstKWh: null, tail: null }
  return { ...window, firstKWh: tier.firstKWh, tail: tier.excess }
}

function sales(f: Facts, days: Day[], home: DetailHome): Benefit | undefined {
  if (!home.solar || !home.exportLimitKW || !f.creditDates) return
  const sale = storedWindow(f)
  if (
    home.battery &&
    sale &&
    Number(sale.first) > 0 &&
    days.some((day) => day.effort.includes('stored-sale') && Number(day.storedSolarKWh) > 0)
  ) {
    const hours = sale.from + '–' + sale.until
    const feature = 'Stored solar · ' + cents(sale.first) + '/kWh'
    if (sale.firstKWh === null) return { feature, condition: hours + ' daily' }
    const average = f.automatic?.averageMonths
    const first =
      'First ' +
      sale.firstKWh +
      (average ? ' kWh/day averaged per ' + (average === 1 ? 'month' : 'quarter') : ' kWh daily')
    const limit = f.schedule?.sharedExportTier
      ? hours + ' · ' + first + ' shared with direct solar'
      : first + ' at ' + hours
    const excess = sale.tail === null ? 'credit unknown' : cents(sale.tail) + '/kWh'
    return { feature, condition: limit + ', then ' + excess + '.' }
  }
  const direct =
    f.schedule && !f.schedule.sell.periods.length ? f.schedule.sell.default : f.directAUDPerKWh
  if (Number(direct) > 0 && days.some((day) => Number(day.directSolarKWh) > 0))
    return {
      feature: 'Direct solar · ' + cents(direct) + '/kWh',
      condition:
        f.schedule || f.directAllDay
          ? 'All day, subject to export limits'
          : '08:00–16:00, subject to export limits',
    }
  return
}

function freeWindow(f: Facts) {
  if (f.imports?.window) return f.imports.window
  if (f.schedule?.clock !== 'LOCAL') return
  const periods = f.schedule.buy.periods.filter((b) => b.price !== null && Number(b.price) === 0)
  const [period] = periods
  if (
    periods.length !== 1 ||
    !period ||
    period.season ||
    period.days !== 'daily' ||
    period.houseOnly
  )
    return
  const tier = period.allowance
  if (tier === 'uncapped')
    return { ...period, uncapped: true, dailyKWh: null, excessAUDPerKWh: null }
  return { ...period, dailyKWh: tier?.firstKWh ?? null, excessAUDPerKWh: tier?.excess ?? null }
}

function windowOffer(f: Facts): Benefit | undefined {
  const window = freeWindow(f)
  if (!window) return
  const limit = window.dailyKWh
  let condition = 'uncapped' in window ? 'No cap' : 'Daily allowance unknown'
  if (limit !== null) {
    const excess = inclusive(window.excessAUDPerKWh, f.purchaseGST)
    condition =
      limit +
      ' kWh shared daily · ' +
      (excess === null ? 'excess price unknown' : 'then ' + cents(excess) + '/kWh')
  }
  return { feature: 'Free hours · ' + window.from + '–' + window.until, condition }
}

/** Describe one usable benefit, without ranking prices or inferring permission from a flow. */
export function mainOffer(
  row: Pick<Row, 'facts' | 'status' | 'blocks' | 'summer' | 'winter'>,
  home: DetailHome,
): Benefit {
  const f = row.facts
  if (row.status === 'review-inactive' || f.kind !== 'recurring' || row.blocks.length) return {}
  const days = [row.summer, row.winter].filter(
    (day): day is Day => day?.netAUD.status === 'indicative',
  )
  const sale = sales(f, days, home)
  if (sale) return sale
  if (f.reward && days.some((day) => Number(day.lowImportRewardAUD) > 0))
    return {
      feature: amount(f.reward.noEveningImportsAUD) + ' daily reward',
      condition: f.reward.hourly
        ? 'Under 0.03 kWh from the grid each hour, 6–9 pm.'
        : 'No evening grid purchases.',
    }
  if (f.payment && days.some((day) => Number(day.paymentDiscountAUD) > 0))
    return {
      feature: 'Payment discount',
      condition: f.payment.debit ? 'Pay on time by direct debit.' : 'Pay on time',
    }
  return windowOffer(f) ?? {}
}

export function offerGuide(row: Row, home: DetailHome): PlanGuide {
  const household: PlanGuide['household'] = []
  const { summer, winter, facts } = row
  if (
    facts.kind === 'recurring' &&
    facts.imports?.window &&
    summer &&
    winter &&
    summer.freeHouseKWh !== null &&
    winter.freeHouseKWh !== null
  ) {
    household.push({
      label: 'Home in free hours',
      value:
        energy(summer.freeHouseKWh) + ' in summer · ' + energy(winter.freeHouseKWh) + ' in winter',
    })
  }
  if (home.solar && home.exportLimitKW === 0)
    household.push({ label: 'Grid export', value: 'Zero · no solar sales' })
  return { ...mainOffer(row, home), household }
}

export function restrictions(row: Row) {
  const { facts, exclusions, ownerConflicts } = row
  const unpriced = offerTab(row) === 'Unpriced'
  const notes: string[] = []
  if (exclusions.length) notes.push('Requires ' + conditions(exclusions) + '.')
  if (facts.enrolment === 'closed') notes.push('Closed to new customers.')
  if (facts.enrolment === 'disputed') notes.push('Enrolment disputed.')
  if (row.checks.includes(tangoMeter)) notes.push(tangoMeter)
  if (row.checks.includes(sumoIncome)) notes.push(sumoIncome)
  if (circuitWarning(row.checks))
    notes.push(
      unpriced
        ? 'The estimate assumes no extra daily fee for the separate circuit.'
        : 'Separate circuit. Estimate assumes no extra daily fee.',
    )
  else if (facts.controlledLoad)
    notes.push(unpriced ? 'This plan uses a separate circuit.' : 'Separate circuit.')
  if (facts.vpp === 'required')
    notes.push(unpriced ? 'This plan requires VPP membership.' : 'VPP membership required.')
  if (facts.vpp === 'assumed-required') notes.push('Check whether VPP membership is required.')
  if (facts.retailerControl === 'required' || facts.retailerControl === 'assumed-required')
    notes.push('Confirm retailer remote control.')
  if (ownerConflicts.length) notes.push('You declined ' + conditions(ownerConflicts) + '.')
  if (row.annualAUD.status === 'held' && !unpriced) notes.push(words(row.annualAUD.reasons))
  return notes.join(' ')
}
