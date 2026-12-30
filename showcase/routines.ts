import type { ComponentProps } from 'svelte'
import type RoutineSummary from '../site/ui/RoutineSummary.svelte'
import type { Query } from '../src/national/request.ts'
import { amount, energy, type Row, type Model } from '../site/html.ts'
import { partialSummary } from './partial.ts'
import { daily } from '../site/words.ts'
import { cents } from '../site/ui/prices.ts'
import { chargingSteps } from '../site/ui/charging.ts'
import { examples } from './generated/cases.ts'

type Summary = ComponentProps<typeof RoutineSummary> & { checkedSaleKey?: string | undefined }
type Strategy = Query['strategy']

type Comparison = Pick<typeof examples.solar.balanced, 'assumptions' | 'comparison' | 'versions'> &
  Partial<Pick<Model, 'reference'>>

export function otherRoutine(strategy: Strategy) {
  return strategy === 'set-and-forget' ? 'balanced' : 'set-and-forget'
}

function winterNote(winter: Row, solar: boolean, alternative: Comparison) {
  const day = winter.winter!
  const paid = day.effort.includes('paid-refill')
  if (!day.effort.includes('free-refill') && !paid) {
    if (day.peakKWh === '0') return 'No evening grid purchases.'
    return 'Buy ' + energy(day.peakKWh) + ' in the evening.'
  }
  if (!day.effort.includes('free-refill')) return 'Only the paid top-up fits this routine.'
  if (solar) {
    if (paid) return 'Include a paid top-up.'
    if (day.solarChargeKWh === '0') return 'Use the free hours to charge.'
    return 'Use solar first, then top up.'
  }
  const key = alternative.comparison.winterPick
  const other = key && alternative.versions[key]
  if (key === winter.facts.key && paid) return 'Use the cheaper early top-up.'
  if (key === winter.facts.key) {
    if (day.peakKWh === '0') return 'The refill covers evening use.'
    return 'Buy ' + energy(day.peakKWh) + ' in the evening.'
  }
  if (!other || alternative.comparison.leadingPair.status !== 'indicative')
    return 'Compare both winter days below.'
  return paid
    ? 'Midday only? ' + other.label + ' costs less.'
    : 'A second timer puts ' + other.label + ' ahead.'
}

// Keep both ends of a local time range together in a wrapping sentence.
function hours({ from, until }: { from: string; until: string }) {
  return from + '\u2060–\u2060' + until
}

function winterCharging(winter: Row, { solar, importLimitKW }: Comparison['assumptions']) {
  const bands = winter.timeline.find((t) => t.period === 'winter')?.bands ?? []
  const steps = chargingSteps(bands)
  const peak = bands.find((b) => b.action === 'peak')
  let note = ''
  if (solar && Number(winter.winter?.peakKWh) > 0)
    note = 'Buy the remaining ' + energy(winter.winter!.peakKWh) + ' in the evening.'
  else if (solar) note = 'Keep it for tonight.'
  else if (peak?.kWh && Number(peak.kWh) > 0)
    note = 'Buy the remaining ' + energy(peak.kWh) + ' at ' + hours(peak) + '.'
  return {
    title: 'Winter charging with ' + winter.label,
    steps,
    note,
    allowance: sharedAllowance(winter, importLimitKW),
  }
}

function sharedAllowance(winter: Row, importLimitKW: number | undefined) {
  const window = winter.timeline
    .find((t) => t.period === 'winter')
    ?.bands.find((b) => b.action === 'free-refill')?.tier
  const house = winter.winter?.freeHouseKWh
  if (!window || window.firstKWh == null || house == null) return undefined
  const used = energy(house).replace(' ', ' ')
  const allowance = 'Your home uses ' + used + ' of the shared ' + window.firstKWh + ' kWh.'
  if (importLimitKW === undefined) return allowance
  return (
    allowance + ' The ' + importLimitKW + ' kW import limit covers home use and charging together.'
  )
}

function storedWindow({ facts }: Row) {
  if (facts.kind !== 'recurring') return
  if (facts.sale) return facts.sale
  const period = facts.schedule?.stored?.periods[0]
  if (!period?.allowance || period.allowance === 'uncapped') return
  return { ...period, first: period.price, firstKWh: period.allowance.firstKWh }
}

function summerAdvice(
  summer: Row,
  tie: boolean,
  { solar, exportLimitKW }: Comparison['assumptions'],
) {
  if (tie) return { note: 'More than one plan shares the lowest cost.' }
  if (!solar) return { note: 'See the summer costs below.' }
  if (exportLimitKW === 0) return { note: 'Grid export is set to zero.' }
  const sale = storedWindow(summer)
  const day = summer.summer
  if (!sale || !day?.effort.includes('stored-sale'))
    return {
      note:
        day?.directSolarKWh === '0'
          ? 'No spare solar to export.'
          : 'Sell spare solar as you generate it.',
    }
  return {
    note: 'Sell ' + energy(day.storedSolarKWh) + ' at ' + hours(sale) + ' if eligible.',
    check: `Does ${summer.label} pay ${cents(sale.first)}/kWh for the first ${sale.firstKWh} kWh of stored solar?`,
  }
}

// Use the worker’s exact ranking and ties within each period.
export function picks(scenario: 'solar' | 'winter', strategy: Strategy) {
  const prepared = examples[scenario]
  const summary = planPicks(prepared[strategy], prepared[otherRoutine(strategy)])
  if (!summary.charging) throw Error('Missing prepared charging instructions')
  return { ...summary, charging: summary.charging }
}

export function planPicks(
  { comparison, versions, assumptions, reference }: Comparison,
  alternative: Comparison,
): Summary {
  const { annualPick, summerPick, winterPick, leadingPair: pair } = comparison
  const matches = Object.values(versions).filter((row) => row.visible)
  if (!annualPick || (pair.status !== 'indicative' && matches.length > 1)) {
    const summary = partialSummary(matches, assumptions.importLimitKW)
    const only = annualPick ? versions[annualPick] : undefined
    if (only?.winter) return { ...summary, charging: winterCharging(only, assumptions) }
    return summary
  }
  const annual = versions[annualPick]
  const summer = summerPick && versions[summerPick]
  const winter = winterPick && versions[winterPick]
  if (
    !annual ||
    annual.annualAUD.status !== 'indicative' ||
    !summer ||
    !summer.summer ||
    !winter ||
    !winter.winter
  )
    throw Error('Missing example picks')
  let annualLabel = 'Annual pick'
  if (
    reference?.status === 'indicative' &&
    reference.differences[annualPick]?.cheaperKey === reference.key
  )
    annualLabel = 'Lowest matching cost'
  if (matches.length === 1) annualLabel = 'Only match'
  const solar = assumptions.solar
  const advice = summerAdvice(summer, comparison.summerTie, assumptions)
  const winterSale = winter.winter.effort.includes('stored-sale')
  let checkedSaleKey = winterSale ? winter.facts.key : undefined
  if (advice.check) checkedSaleKey = summer.facts.key
  return {
    title: 'Plan picks and charging',
    facts: [
      {
        label: annualLabel,
        value: pair.status === 'indicative' && pair.tie ? 'Tie' : annual.label,
        note: amount(annual.annualAUD.value) + ' per year',
      },
      {
        label: matches.length === 1 ? 'Summer' : 'Summer pick',
        value: comparison.summerTie ? 'Tie' : summer.label,
        cost: daily(summer.summer) + '/day',
        note: advice.note,
      },
      {
        label: matches.length === 1 ? 'Winter' : 'Winter pick',
        value: comparison.winterTie ? 'Tie' : winter.label,
        cost: daily(winter.winter) + '/day',
        note: winterNote(winter, solar, alternative),
      },
    ],
    charging: winterCharging(winter, assumptions),
    checkedSaleKey,
    check:
      advice.check ??
      (winterSale
        ? 'Does ' + winter.label + ' pay the higher rate for stored solar in winter?'
        : undefined),
  } satisfies Summary
}

export function disputedTimer() {
  const timer = Object.values(examples.disputed.versions).find((row) => row.datedExamples)
    ?.datedExamples?.june
  if (timer?.status !== 'physical-only') throw Error('Missing disputed timer example')
  const charge = timer.charging
  const date = new Date(timer.date).toLocaleDateString('en-AU', {
    dateStyle: 'long',
    timeZone: 'UTC',
  })
  return {
    title: 'Winter routine',
    facts: [
      { label: date, value: 'Price disputed', note: 'Wait before setting a timer.' },
      {
        label: 'Listed hours',
        value: charge.from + '–' + charge.until,
        note: energy(charge.houseKWh) + ' for your home.',
      },
      {
        label: 'Room to charge',
        value: energy(charge.usefulInputKWh),
        note: 'No confirmed free allowance.',
      },
    ],
    check:
      'The listing gives no price unit. Ask the retailer for the price per kWh and the daily limit.',
  } satisfies Summary
}
