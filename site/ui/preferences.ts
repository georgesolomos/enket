import type { Query, HomeRequest } from '../../src/national/request.ts'

export const gridOptions = [
  ['never', 'Never'],
  ['free', 'Free hours only'],
  ['worthwhile', 'When worthwhile'],
] as const

export type Preset = Query['strategy']
export type Routine = Preset | 'custom'
export type Actions = { grid: (typeof gridOptions)[number][0]; share: number }
export type Preferences = Actions & { routine: Routine }
export type PlanPreferences = { control: 'include' | 'exclude'; payment: Query['payment'] }
export const defaultPlan: PlanPreferences = {
  control: 'include',
  payment: { payOnTime: true, directDebit: true },
}

const presets: Record<Preset, Actions> = {
  'set-and-forget': { grid: 'free', share: 0 },
  balanced: { grid: 'worthwhile', share: 50 },
  'maximise-earnings': { grid: 'worthwhile', share: 100 },
}

/** Presets change battery actions only. Plan preferences stay independent. */
export function preset(routine: Preset): Preferences {
  return { routine, ...presets[routine] }
}

export const defaults = preset('balanced')

/** A custom routine supplies every action explicitly. Use the worker's
 * adjustable Balanced calculation so a previous preset cannot veto an edit. */
export function comparisonChoices(
  home: HomeRequest['home'],
  choices: Preferences,
  plan: PlanPreferences,
) {
  // Including a plan leaves any compulsory agreement for the household to confirm.
  const control = home.battery && plan.control === 'exclude' ? 'decline' : 'ask'
  const { routine, grid, share } = home.battery ? choices : defaults
  const sales = home.battery && home.solar
  return {
    home: { ...home, freeCharging: grid === 'free' ? 'only' : 'ask' },
    strategy: routine === 'custom' ? 'balanced' : routine,
    gridCharging: grid === 'never' ? 'decline' : 'ask',
    storedSales: sales && share === 0 ? 'decline' : 'ask',
    saleSharePercent: sales ? share : undefined,
    payment: plan.payment,
    // One household answer covers both requirements. The plan's evidence
    // and the worker's permission checks remain independent.
    vpp: control,
    retailerControl: control,
  } satisfies Omit<HomeRequest, 'at'>
}
