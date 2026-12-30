import type { Query, HomeRequest } from '../../src/national/request.ts'

export const gridOptions = [
  ['never', 'Never'],
  ['free', 'Free hours only'],
  ['worthwhile', 'When worthwhile'],
] as const

export type Preset = Query['strategy']
export type Routine = Preset | 'custom'
export type Actions = { grid: (typeof gridOptions)[number][0]; share: number }
export type Preferences = Actions & { routine: Routine; control: Query['retailerControl'] }

const presets: Record<Preset, Actions> = {
  'set-and-forget': { grid: 'free', share: 0 },
  balanced: { grid: 'worthwhile', share: 50 },
  'maximise-earnings': { grid: 'worthwhile', share: 100 },
}

/** A routine changes only battery actions. Preserve the household's answer
 * about plans requiring remote control, including VPP membership. */
export function preset(routine: Preset, control: Preferences['control'] = 'ask'): Preferences {
  return { routine, ...presets[routine], control }
}

export const defaults = preset('balanced')

/** A custom routine supplies every action explicitly. Use the worker's
 * adjustable Balanced calculation so a previous preset cannot veto an edit. */
export function batteryChoices(home: HomeRequest['home'], choices: Preferences) {
  const { routine, grid, share, control } = home.battery ? choices : defaults
  const sales = home.battery && home.solar
  return {
    home: { ...home, freeCharging: grid === 'free' ? 'only' : 'ask' },
    strategy: routine === 'custom' ? 'balanced' : routine,
    gridCharging: grid === 'never' ? 'decline' : 'ask',
    storedSales: sales && share === 0 ? 'decline' : 'ask',
    saleSharePercent: sales ? share : undefined,
    // One household answer covers both requirements. The plan's evidence
    // and the worker's permission checks remain independent.
    vpp: control,
    retailerControl: control,
  } satisfies Omit<HomeRequest, 'at'>
}
