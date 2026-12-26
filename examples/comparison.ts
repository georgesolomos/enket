// Synthetic offers and assumptions. One shared two-day winter trace.
import { compareScenario, type ComparisonInput } from '../src/comparison/compare.ts'
import { detail } from '../src/ingest/source.ts'
import { normalise } from '../src/offer.ts'
import { flat, policies, scenarios, uncapped } from './dispatch.ts'
import { example, household, period, plan, winter } from './opportunities.ts'

export const tiered = normalise(
  detail.parse({
    ...example,
    planId: 'free-tier',
    electricityContract: {
      ...example.electricityContract,
      tariffPeriod: [
        {
          ...period,
          timeOfUseRates: period.timeOfUseRates.map((b, i) =>
            i !== 1 ? b : { ...b, period: 'P1D', rates: [{ ...b.rates[0], volume: 12 }] },
          ),
        },
      ],
    },
  }),
)

export const input = {
  at: '2026-07-01T00:00:00Z',
  profile: household,
  scenario: scenarios[1]!,
  policy: policies[1]!,
  // Separate P4 thought experiments. The export case begins with a full battery.
  day: { ...winter, export: { ...winter.export, startWh: household.battery.usableWh } },
} satisfies ComparisonInput

export const candidates = [tiered, plan, flat].map((offer) => ({
  offer,
  terms: {
    ...uncapped,
    billing: { ...uncapped.billing, planId: offer.detail.planId },
    charge: { ...uncapped.charge, dailyWh: offer === tiered ? null : uncapped.charge.dailyWh },
  },
}))

if (import.meta.main) {
  const comparison = compareScenario(input, candidates)
  if (process.argv.includes('--json')) console.log(JSON.stringify(comparison, null, 2))
  else {
    console.table(
      comparison.rows.map(({ evidence, day, result }) => {
        const free = evidence.freeImport[0]
        const window = free?.windows[0]
        return {
          plan: evidence.planId,
          zeroTier: window ? window.startTime + '–' + window.endTime : '—',
          listedKWh: free?.volume ?? '—',
          charge: day?.charge.status,
          export: day?.export.status,
          dispatch: result.status,
          billAUD: 'bill' in result ? result.bill.totalAUD : '—',
          comparisonAUD: result.status === 'modelled' ? result.comparisonAUD : '—',
        }
      }),
    )
    for (const { evidence, result } of comparison.rows) {
      if (result.status === 'unresolved') console.log(evidence.planId, result.issues)
    }
  }
}
