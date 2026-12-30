import type { ComponentProps } from 'svelte'
import type RoutineSummary from '../site/ui/RoutineSummary.svelte'
import type { Query } from '../src/national/request.ts'
import { energy } from '../site/format.ts'
import { winterCharging } from '../site/ui/charging.ts'
import { examples } from './generated/cases.ts'

type Summary = ComponentProps<typeof RoutineSummary>
type Strategy = Query['strategy']

import { planPicks } from '../site/routines.ts'
export { planAdvice, otherRoutine, planPicks } from '../site/routines.ts'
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
