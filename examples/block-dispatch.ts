// Reuse the P7d rates and P5 weather cases. Both battery actions here
// assume scheduled operation and permission under the fictional contract.
import {
  compareBlockPolicies,
  type BlockContract,
  type BlockPolicy,
} from '../src/dispatch/blocks.ts'
import { profile } from '../src/profile.ts'
import { terms } from './blocks.ts'
import { scenarios } from './dispatch.ts'
import { household } from './opportunities.ts'

export const contract: BlockContract = {
  pricing: terms,
  gridCharging: { permitted: true, operation: 'scheduled' },
  batteryExport: { permitted: true, operation: 'scheduled' },
}

const charge = { targetWh: 12000, maxAUDPerKWh: '0' }
export const policies: BlockPolicy[] = [
  { kind: 'self-consumption' },
  { kind: 'scheduled', charge },
  { kind: 'selective-export', charge, keepWh: 6000, minAUDPerKWh: '0.15' },
  { kind: 'selective-export', charge, keepWh: 6000, minAUDPerKWh: '0.05' },
]
export const cases = scenarios.map((scenario) => ({
  profile: profile.parse(household),
  scenario,
  contract,
  policies,
}))

if (import.meta.main) {
  const results = cases.map(compareBlockPolicies)
  if (process.argv.includes('--json')) console.log(JSON.stringify(results, null, 2))
  else
    console.table(
      results.flatMap(({ scenarioId, runs }) =>
        runs.map((r) => {
          if (r.status !== 'modelled') throw Error(r.status)
          const { policy, settlement } = r
          return {
            days: scenarioId,
            policy:
              policy.kind === 'selective-export'
                ? 'Sell from $' + policy.minAUDPerKWh
                : policy.kind,
            freeWh: settlement.days.reduce((v, d) => v + d.imports.first!.wh, 0),
            premiumWh: settlement.days.reduce((v, d) => v + d.exports.first!.wh, 0),
            tailSalesWh: settlement.days.reduce((v, d) => v + d.exports.tail!.wh, 0),
            finalWh: Number(r.finalBatteryWh.toFixed(2)),
            netEnergyAUD: settlement.netEnergyAUD,
            comparisonAUD: r.comparisonAUD,
          }
        }),
      ),
    )
}
