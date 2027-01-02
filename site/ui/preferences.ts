import type { Query, HomeRequest } from '../../src/national/request.ts'

export const gridOptions = [
  ['never', 'Never'],
  ['free', 'Free hours only'],
  ['worthwhile', 'When worthwhile'],
] as const

export type Preset = Query['strategy']
export type Routine = Preset | 'custom'
export type Actions = { grid: (typeof gridOptions)[number][0]; share: number }
// While a preset is active, keep the last custom controls with this home.
export type Preferences = Actions & { routine: Routine; custom?: Actions | undefined }
export type Payment = Query['payment']
export const defaultPayment: Payment = { payOnTime: true, directDebit: true }
export type QuickFilters = Pick<
  Query,
  'noVppOnly' | 'freeHoursOnly' | 'eveningBoostOnly' | 'shortlistOnly'
>
export const clearFilters: QuickFilters = {
  noVppOnly: false,
  freeHoursOnly: false,
  eveningBoostOnly: false,
  shortlistOnly: false,
}

const presets: Record<Preset, Actions> = {
  'set-and-forget': { grid: 'free', share: 0 },
  balanced: { grid: 'worthwhile', share: 50 },
  'maximise-earnings': { grid: 'worthwhile', share: 100 },
}

/** Presets change battery actions only. Filters and payment choices stay independent. */
export function preset(routine: Preset): Preferences {
  return { routine, ...presets[routine] }
}

export const defaults = preset('balanced')

/** A custom routine supplies every action explicitly. Use the worker's
 * adjustable Balanced calculation so a previous preset cannot veto an edit. */
export function comparisonChoices(
  home: HomeRequest['home'],
  choices: Preferences,
  payment: Payment,
) {
  const { routine, grid, share } = home.battery ? choices : defaults
  const sales = home.battery && home.solar
  return {
    home: { ...home, freeCharging: grid === 'free' ? 'only' : 'ask' },
    strategy: routine === 'custom' ? 'balanced' : routine,
    gridCharging: grid === 'never' ? 'decline' : 'ask',
    storedSales: sales && share === 0 ? 'decline' : 'ask',
    saleSharePercent: sales ? share : undefined,
    payment,
    // Changing which plans to compare never supplies or refuses consent.
    vpp: 'ask',
    retailerControl: 'ask',
  } satisfies Omit<HomeRequest, 'at'>
}
