import { circuitWarning, sumoIncome, tangoMeter } from '../src/national/terms.ts'
import { storedWindow } from './offers.ts'
import type { Query } from '../src/national/request.ts'
import type { Row, Model } from './model.ts'
import { amount, energy, daily } from './format.ts'
import { partialSummary } from './partial.ts'
import { cents } from './ui/prices.ts'
import { storedSaleNote } from './ui/details.ts'
import { describeDifference, nameIndex, pickSaving, planName } from './ui/savings.ts'
import type { DetailHome } from './ui/details.ts'

type Fact = {
  label: string
  value: string
  cost?: string
  note?: string
  key?: string
  saving?: string | undefined
  close?: boolean
}
type Summary = {
  title: string
  annualCredit?: boolean
  closePair?: string | undefined
  facts: [Fact, Fact, Fact]
}
type Strategy = Query['strategy']

type Comparison = Pick<Model, 'comparison' | 'versions'> & { assumptions: DetailHome } & Partial<
    Pick<Model, 'reference'>
  >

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
    ? 'Midday only? ' + planName(alternative, other) + ' costs less.'
    : 'A second timer puts ' + planName(alternative, other) + ' ahead.'
}

function solarAdvice(row: Row, { battery, exportLimitKW }: Comparison['assumptions']) {
  if (exportLimitKW === 0) return { note: 'Grid export is set to zero.' }
  const selling = [row.summer, row.winter].some(
    (day) =>
      day?.netAUD.status === 'indicative' &&
      day.effort.includes('stored-sale') &&
      Number(day.storedSolarKWh) > 0,
  )
  if (selling) {
    if (!battery || row.facts.kind !== 'recurring' || row.annualAUD.status === 'held') return
    const sale = storedWindow(row.facts)
    if (!sale || Number(sale.first) <= 0) return
    if (sale.firstKWh !== null) return { note: storedSaleNote(sale, row.summer, row.winter) }
    return {
      note: `Schedule battery exports from ${sale.from} to ${sale.until} to earn ${cents(sale.first)}/kWh for spare stored solar.`,
    }
  }
  if (row.summer?.netAUD.status !== 'indicative') return
  return {
    note:
      row.summer.directSolarKWh === '0'
        ? 'No spare solar to export.'
        : 'Sell spare solar as you generate it.',
  }
}

export function planAdvice(
  row: Row,
  home: Comparison['assumptions'],
  alternative?: Comparison,
): { check?: string | undefined; note?: string | undefined } | undefined {
  const day = row.winter
  if (row.blocks.length || !day || row.facts.kind !== 'recurring') return
  if (day.netAUD.status === 'held') {
    if (day.netAUD.reasons.includes('unknown-excess'))
      return { check: 'What rate applies above the shared daily allowance?' }
    return
  }
  if (home.solar) return solarAdvice(row, home)
  if (!home.battery) return
  return { note: winterNote(row, alternative) }
}

// A specific allowance only applies across rows if every listed limit agrees.
function incompletePicks(matches: Row[], importLimitKW: number | undefined) {
  const limits = new Set(
    matches.map(({ facts }) =>
      facts.kind === 'recurring' ? facts.imports?.window?.dailyKWh : null,
    ),
  )
  const limit = limits.size === 1 ? ([...limits][0] ?? undefined) : undefined
  return partialSummary(matches, importLimitKW, limit)
}

// This comparison is between the two leading matches, independently of the bill reference.
function closePair({ comparison, versions, assumptions }: Comparison) {
  const change = comparison.eveningChange
  if (change) {
    const name = planName({ versions, assumptions }, versions[change.key]!)
    return (
      'With the same average use but varying evening heating and cooling, ' +
      name +
      ' could cost ' +
      amount(change.savingAUD) +
      ' less per year than the annual pick.'
    )
  }
  const pair = comparison.leadingPair
  if (pair.status !== 'indicative' || pair.tie || !pair.close) return
  const [first, next] = pair.keys
  const runnerUp = planName({ versions, assumptions }, versions[next]!)
  const seasonal = pair.seasonalTradeOff ? ' The cheaper plan changes with the season.' : ''
  return describeDifference(pair, first) + ' than ' + runnerUp + ' for the year.' + seasonal
}

export function planPicks({
  comparison,
  versions,
  assumptions,
  reference = null,
}: Comparison): Summary {
  const { annualPick, summerPick, winterPick, leadingPair: pair } = comparison
  const matches = Object.values(versions).filter((row) => row.visible)
  function partial() {
    const name = nameIndex({ versions, assumptions })
    // Inspection prices are never fallback picks, even on a shortlist.
    const available = matches.filter((row) => {
      if (row.blocks.includes('restricted sign-up')) return false
      // A held example can still explain its missing allowance.
      if (
        row.annualAUD.status === 'held' &&
        row.summer?.netAUD.status !== 'indicative' &&
        row.winter?.netAUD.status !== 'indicative'
      )
        return true
      // A connection limit can hold winter while leaving summer intact.
      return row.blocks.every((block) => block === 'import-limit')
    })
    if (!available.length) {
      const reason = matches.some((row) => row.blocks.includes('restricted sign-up'))
        ? 'Sign-up conditions apply'
        : 'Check the plan requirements'
      return {
        title: 'Plan picks',
        facts: [
          { label: 'Annual', value: 'No ordinary switch' },
          { label: 'Summer', value: reason },
          { label: 'Winter', value: reason },
        ],
      } satisfies Summary
    }
    const rows = available.map((row) => ({ ...row, label: name(row) }))
    return incompletePicks(rows, assumptions.importLimitKW)
  }
  if (!annualPick || (pair.status !== 'indicative' && matches.length > 1)) return partial()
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
    return partial()
  const gap = reference?.status === 'indicative' ? reference.differences[annualPick] : undefined
  function pick(
    row: Row,
    period: 'annual' | 'summer' | 'winter',
    label: string,
    cost: string,
    tie: boolean,
  ) {
    const key = row.facts.key
    const notes = tie ? ['Equal lowest cost'] : []
    for (const warning of [tangoMeter, sumoIncome]) {
      if (row.checks.includes(warning)) notes.push(warning)
      if (
        reference?.status === 'indicative' &&
        reference.key !== key &&
        versions[reference.key]?.checks.includes(warning)
      )
        notes.push('Current plan — ' + warning)
    }
    if (circuitWarning(row.checks))
      notes.push('Check the circuit fee. An extra charge could change the pick.')
    else if (
      reference?.status === 'indicative' &&
      circuitWarning(versions[reference.key]?.checks ?? [])
    )
      notes.push('Check the circuit fee on your current plan.')
    return {
      label,
      value: planName({ versions, assumptions }, row),
      key,
      cost,
      saving: pickSaving(reference, key, period),
      ...(notes.length && { note: notes.join(' · ') }),
    }
  }
  return {
    title: 'Plan picks',
    annualCredit: Number(annual.annualAUD.value) < 0,
    closePair: closePair({ comparison, versions, assumptions }),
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
