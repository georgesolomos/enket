import type { HomeRequest } from '../../src/engine.ts'

export const at = '2026-12-26T05:17:00Z'

type Home = HomeRequest['home']

export function createHome(overrides: Partial<Home> = {}): Home {
  return { postcode: '5000', solar: true, battery: true, ...overrides }
}

type RequestOverrides = Omit<Partial<HomeRequest>, 'home'> & { home?: Partial<Home> }

// Leave optional fields absent so the engine applies its own defaults.
export function createRequest({ home, ...overrides }: RequestOverrides = {}): HomeRequest {
  return { at, home: createHome(home), ...structuredClone(overrides) }
}
