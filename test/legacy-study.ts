// Reproduce the original P5–P7 regression cases, including the capacity
// boundary and the 19–20 cent winter reversal. The examples now use a
// larger system. Both use the same deliberately fixed synthetic AC traces.
import { household as current } from '../examples/opportunities.ts'
import { scenarios as traces } from '../examples/dispatch.ts'
import { input as single } from '../examples/comparison.ts'
import { study as multi } from '../examples/scenarios.ts'
import { cases as blocks } from '../examples/block-dispatch.ts'
import { profile } from '../src/profile.ts'
import type { Scenario } from '../src/dispatch/scenario.ts'

export const household = {
  ...current,
  site: { ...current.site, solarPeakW: 8000 },
  battery: { ...current.battery, usableWh: 13500 },
}
export const scenarios: Scenario[] = traces.map((trace) => ({
  ...trace,
  solarBasis: { arrayPeakW: household.site.solarPeakW },
}))
export const input = {
  ...single,
  profile: household,
  scenario: scenarios[1]!,
  day: { ...single.day, export: { ...single.day.export, startWh: household.battery.usableWh } },
}
export const study = {
  ...multi,
  profile: { ...household, priorities: multi.profile.priorities },
  cases: scenarios.map((scenario) => ({ scenario })),
}
export const cases = blocks.map((block, i) => ({
  ...block,
  profile: profile.parse(household),
  scenario: scenarios[i]!,
}))
