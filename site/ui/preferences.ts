import type { Query, HomeRequest } from '../../src/national/request.ts'

export const gridOptions = [
  ['never', 'Never'],
  ['free', 'Free hours only'],
  ['worthwhile', 'When worthwhile'],
] as const

export type Preferences = Pick<Query, 'vpp' | 'retailerControl'> & {
  grid: (typeof gridOptions)[number][0]
  sell: boolean
}

export const defaults: Preferences = {
  grid: 'worthwhile',
  sell: true,
  vpp: 'ask',
  retailerControl: 'ask',
}

/** Model possible actions without agreeing to compulsory terms. A routine may
 * do less than the household allows. Ignore choices for absent equipment. */
export function batteryChoices(home: HomeRequest['home'], choices: Preferences) {
  const { grid, sell, vpp, retailerControl } = home.battery ? choices : defaults
  return {
    home: { ...home, freeCharging: grid === 'free' ? 'only' : 'ask' },
    gridCharging: grid === 'never' ? 'decline' : 'ask',
    storedSales: home.solar && !sell ? 'decline' : 'ask',
    vpp,
    retailerControl,
  } satisfies Omit<HomeRequest, 'at'>
}
