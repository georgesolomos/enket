import type { ComponentProps } from 'svelte'
import type RoutineSummary from '../site/ui/RoutineSummary.svelte'
import type { Query } from '../src/national/request.ts'
import { amount, energy, type Row } from '../site/html.ts'
import { daily } from '../site/words.ts'
import { cents } from '../site/ui/prices.ts'
import { chargingSteps } from '../site/ui/charging.ts'
import { examples } from './generated/cases.ts'

type Summary = ComponentProps<typeof RoutineSummary>
type Strategy = Query['strategy']

type Comparison = typeof examples.solar.balanced

export function otherRoutine(strategy: Strategy) {
  return strategy === 'set-and-forget' ? 'balanced' : 'set-and-forget'
}

function winterNote(winter: Row, solar: boolean, alternative: Comparison) {
  if (!winter.winter?.effort.includes('free-refill'))
    return 'Buy ' + energy(winter.winter?.peakKWh ?? null) + ' in the evening.'
  if (solar) return 'Use solar first, then top up.'
  const paid = winter.winter.effort.includes('paid-refill')
  const key = alternative.comparison.winterPick
  const other = key && alternative.versions[key]
  if (key === winter.facts.key && paid) return 'Use the cheaper early top-up.'
  if (key === winter.facts.key) return 'The lower evening rate saves money after the free refill.'
  if (!other) return 'Compare both winter days below.'
  return paid
    ? 'Midday only? ' + other.label + ' costs less.'
    : 'A second timer puts ' + other.label + ' ahead.'
}

// Keep both ends of a local time range together in a wrapping sentence.
function hours({ from, until }: { from: string; until: string }) {
  return from + '\u2060–\u2060' + until
}

function winterCharging(winter: Row, solar: boolean) {
  const bands = winter.timeline.find((t) => t.period === 'winter')?.bands ?? []
  const steps = chargingSteps(bands)
  const peak = bands.find((b) => b.action === 'peak')
  let note = ''
  if (solar) note = 'Keep it for tonight.'
  else if (peak?.kWh && Number(peak.kWh) > 0)
    note = 'Buy the remaining ' + energy(peak.kWh) + ' at ' + hours(peak) + '.'
  return {
    title: 'Winter charging with ' + winter.label,
    steps,
    note,
    allowance: sharedAllowance(winter),
  }
}

function sharedAllowance(winter: Row) {
  const window = winter.timeline
    .find((t) => t.period === 'winter')
    ?.bands.find((b) => b.action === 'free-refill')?.tier
  const house = winter.winter?.freeHouseKWh
  if (!window || window.firstKWh == null || house == null) return undefined
  const used = energy(house).replace(' ', ' ')
  return 'Your home uses ' + used + ' of the shared ' + window.firstKWh + ' kWh.'
}

function summerAdvice(summer: Row, tie: boolean, solar: boolean) {
  if (tie) return { note: 'Both plans cost the same.' }
  if (!solar) return { note: 'Compare both summer days below.' }
  const sale = summer.facts.kind === 'recurring' && summer.facts.schedule?.stored?.periods[0]
  const day = summer.summer
  if (
    !sale ||
    !sale.allowance ||
    sale.allowance === 'uncapped' ||
    !day?.effort.includes('stored-sale')
  )
    return { note: 'Sell spare solar as you generate it.' }
  return {
    note: 'Sell ' + energy(day.storedSolarKWh) + ' at ' + hours(sale) + ' if eligible.',
    check: `Does ${summer.label} pay ${cents(sale.price)}/kWh for the first ${sale.allowance.firstKWh} kWh of stored solar?`,
  }
}

// The prepared cases have two plans each. Use the worker's exact ties before
// filtering the rows instead of ranking rounded display prices in the showcase.
export function picks(scenario: 'solar' | 'winter', strategy: Strategy, shortlist = false) {
  const prepared = examples[scenario]
  return planPicks(prepared[strategy], prepared[otherRoutine(strategy)], shortlist)
}

export function planPicks(
  { comparison, versions, assumptions }: Comparison,
  alternative: Comparison,
  shortlist: boolean,
) {
  const { annualPick, summerPick, winterPick, leadingPair: pair } = comparison
  const annual = annualPick && versions[annualPick]
  const summer = summerPick && versions[summerPick]
  const winter = winterPick && versions[winterPick]
  if (
    !annual ||
    annual.annualAUD.status !== 'indicative' ||
    !summer ||
    !summer.summer ||
    !winter ||
    !winter.winter ||
    pair.status !== 'indicative'
  )
    throw Error('Missing example picks')
  const solar = assumptions.solar
  const advice = summerAdvice(summer, pair.summer.tie, solar)
  return {
    title: 'Plan picks and charging',
    facts: [
      {
        label: shortlist ? 'Annual pick · All plans' : 'Annual pick',
        value: pair.tie ? 'Tie' : annual.label,
        note: amount(annual.annualAUD.value) + ' per year',
      },
      {
        label: 'Summer pick',
        value: pair.summer.tie ? 'Tie' : summer.label,
        cost: daily(summer.summer) + '/day',
        note: advice.note,
      },
      {
        label: 'Winter pick',
        value: pair.winter.tie ? 'Tie' : winter.label,
        cost: daily(winter.winter) + '/day',
        note: winterNote(winter, solar, alternative),
      },
    ],
    charging: winterCharging(winter, solar),
    check: advice.check,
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
