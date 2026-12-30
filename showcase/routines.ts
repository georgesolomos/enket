import type { ComponentProps } from 'svelte'
import type RoutineSummary from '../site/ui/RoutineSummary.svelte'
import type { Query } from '../src/national/request.ts'
import type { Row, Model } from '../site/model.ts'
import { amount, energy, daily } from '../site/format.ts'
import { partialSummary } from './partial.ts'
import { cents } from '../site/ui/prices.ts'
import { winterCharging } from '../site/ui/charging.ts'
import { pickSaving } from '../site/ui/savings.ts'
import { examples } from './generated/cases.ts'

type Summary = ComponentProps<typeof RoutineSummary>
type Strategy = Query['strategy']

type Comparison = Pick<typeof examples.solar.balanced, 'assumptions' | 'comparison' | 'versions'> &
  Partial<Pick<Model, 'reference'>>

export function otherRoutine(strategy: Strategy) {
  return strategy === 'set-and-forget' ? 'balanced' : 'set-and-forget'
}

function winterNote(winter: Row, alternative?: Comparison) {
  const day = winter.winter
  if (!day) return
  const paid = day.effort.includes('paid-refill')
  if (!day.effort.includes('free-refill') && !paid) {
    if (day.peakKWh === '0') return 'No evening grid purchases.'
    return 'Buy ' + energy(day.peakKWh) + ' in the evening.'
  }
  if (!day.effort.includes('free-refill')) return 'Only the paid top-up fits this routine.'
  // Only compare winners across routines. Other rows still need their own instructions.
  if (!alternative) return undefined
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

function storedWindow({ facts }: Row) {
  if (facts.kind !== 'recurring') return
  if (facts.sale) return facts.sale
  const period = facts.schedule?.stored?.periods[0]
  if (!period?.allowance || period.allowance === 'uncapped') return
  return { ...period, first: period.price, firstKWh: period.allowance.firstKWh }
}

function summerAdvice(summer: Row, { solar, exportLimitKW }: Comparison['assumptions']) {
  if (!solar || summer.summer?.netAUD.status !== 'indicative') return {}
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

export function planAdvice(row: Row, home: Comparison['assumptions'], alternative?: Comparison) {
  const day = row.winter
  if (!day || row.facts.kind !== 'recurring') return
  if (day.netAUD.status === 'held') {
    if (day.netAUD.reasons.includes('unknown-excess'))
      return { check: 'What rate applies above the shared daily allowance?' }
    return
  }
  const summer = summerAdvice(row, home)
  const winterSale = day.effort.includes('stored-sale')
  const check =
    summer.check ??
    (winterSale
      ? 'Does ' + row.label + ' pay the higher rate for stored solar in winter?'
      : undefined)
  const note = home.solar ? summer.note : winterNote(row, alternative)
  return { check, note }
}

export function picks(scenario: 'solar' | 'winter', strategy: Strategy) {
  return planPicks(examples[scenario][strategy])
}

export function winterExample(scenario: 'solar' | 'winter', strategy: Strategy) {
  const model = examples[scenario][strategy]
  const key = model.comparison.winterPick
  const winter = key && model.versions[key]
  if (!winter) throw Error('Missing prepared charging instructions')
  const charging = winterCharging(winter, model.assumptions)
  if (!charging) throw Error('Missing winter steps')
  return charging
}

export function planPicks({
  comparison,
  versions,
  assumptions,
  reference = null,
}: Comparison): Summary {
  const { annualPick, summerPick, winterPick, leadingPair: pair } = comparison
  const matches = Object.values(versions).filter((row) => row.visible)
  if (!annualPick || (pair.status !== 'indicative' && matches.length > 1))
    return partialSummary(matches, assumptions.importLimitKW)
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
  const gap = reference?.status === 'indicative' ? reference.differences[annualPick] : undefined
  function pick(
    row: Row,
    period: 'annual' | 'summer' | 'winter',
    label: string,
    cost: string,
    tie: boolean,
  ) {
    const key = row.facts.key
    return {
      label,
      value: row.label,
      key,
      cost,
      saving: pickSaving(reference, key, period),
      ...(tie && { note: 'Equal lowest cost' }),
    }
  }
  return {
    title: 'Plan picks',
    facts: [
      {
        ...pick(
          annual,
          'annual',
          matches.length === 1 ? 'Only match' : 'Annual',
          amount(annual.annualAUD.value) + '/year',
          pair.status === 'indicative' && pair.tie,
        ),
        close: !!gap?.close && !gap.tie,
      },
      pick(summer, 'summer', 'Summer', daily(summer.summer) + '/day', comparison.summerTie),
      pick(winter, 'winter', 'Winter', daily(winter.winter) + '/day', comparison.winterTie),
    ],
  }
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
  } satisfies Summary
}
