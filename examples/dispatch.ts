// Synthetic uncapped variants. Do not reuse these assumptions for live offers.
import { assumptions, example, household, plan } from './opportunities.ts'
import { detail } from '../src/ingest/source.ts'
import { normalise } from '../src/offer.ts'
import { dispatch } from '../src/dispatch/run.ts'
import type { Scenario, Policy } from '../src/dispatch/scenario.ts'
import type { OpportunityTerms } from '../src/opportunities/day.ts'

export const flat = normalise(
  detail.parse({
    ...example,
    planId: 'flat',
    displayName: 'Flat',
    electricityContract: {
      ...example.electricityContract,
      tariffPeriod: [
        {
          startDate: '01-01',
          endDate: '12-31',
          dailySupplyCharge: '1.10',
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'singleRate',
          singleRate: { rates: [{ measureUnit: 'KWH', unitPrice: '0.30' }] },
        },
      ],
    },
  }),
)
export const uncapped = {
  ...assumptions,
  charge: { ...assumptions.charge, dailyWh: 'uncapped' },
  export: { ...assumptions.export, dailyWh: 'uncapped' },
} satisfies OpportunityTerms

// Two days, repeated household routine. PV below is available AC Wh from
// 07:00 to 18:00 each day. These illustrative Wh are held fixed when
// comparing storage sizes. The solver sees one interval at a time.
function pair(id: string, start: string, days: number[][]): Scenario {
  const routine = [
    250, 250, 250, 250, 250, 250, 900, 850, 400, 300, 300, 350, 500, 350, 300, 300, 450, 800, 1700,
    1500, 1200, 650, 400, 300,
  ]
  return {
    id,
    label: id,
    provenance: 'Synthetic hourly load and available solar in Adelaide',
    solarBasis: { arrayPeakW: household.site.solarPeakW },
    start,
    intervalMinutes: 60,
    loadWh: days.flatMap(() => routine),
    solarWh: days.flatMap((sun) => [
      ...Array<number>(7).fill(0),
      ...sun,
      ...Array<number>(6).fill(0),
    ]),
    initialBatteryWh: 2000,
    terminalMinimumWh: 2000,
    terminalValueAUDPerKWh: '0.25',
  }
}
const summer = [400, 1100, 2300, 3500, 4400, 4900, 4500, 3800, 2700, 1500, 650]
const winter = [0, 200, 650, 1200, 1800, 2200, 1800, 1050, 650, 100, 0]
const cloudy = [0, 50, 100, 250, 350, 500, 450, 250, 150, 50, 0]
export const scenarios = [
  pair('Sunny summer', '2026-01-11T13:30:00Z', [summer, summer]),
  pair('Winter', '2026-07-11T14:30:00Z', [winter, winter]),
  pair('Consecutive cloudy days', '2026-07-11T14:30:00Z', [cloudy, cloudy]),
]
const charge = { targetWh: 12000, maxAUDPerKWh: '0' }
export const policies: Policy[] = [
  { kind: 'self-consumption' },
  { kind: 'scheduled', charge },
  { kind: 'selective-export', charge, keepWh: 6000 },
]

if (import.meta.main) {
  const rows = []
  for (const scenario of scenarios) {
    for (const offer of [plan, flat]) {
      const terms = { ...uncapped, billing: { ...uncapped.billing, planId: offer.detail.planId } }
      for (const policy of policies) {
        const r = dispatch(offer, household, terms, scenario, policy)
        if (r.status !== 'modelled') throw Error(r.status)
        rows.push({
          days: scenario.id,
          plan: offer.detail.planId,
          policy: policy.kind,
          importWh: r.importedWh,
          exportWh: r.exportedWh,
          freeChargeWh: r.freeGridChargeWh,
          finalWh: Number(r.finalBatteryWh.toFixed(2)),
          billAUD: r.bill.totalAUD,
          adjustmentAUD: Number(Number(r.terminalAdjustmentAUD).toFixed(4)),
          comparisonAUD: r.comparisonAUD,
        })
      }
    }
  }
  console.table(rows)
}
