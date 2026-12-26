// Synthetic weather and tariffs. Choose flat self-consumption explicitly
// as the reference, never pick a different benchmark after seeing the sun.
import { compareScenarios, type ScenarioSet } from '../src/comparison/scenarios.ts'
import { candidates, input } from './comparison.ts'
import { policies, scenarios } from './dispatch.ts'

export const study = {
  at: '2026-01-01T00:00:00Z',
  profile: {
    ...input.profile,
    priorities: [
      'lowerDownside',
      'reserveCoverage',
      'higherSurplus',
      'stableRates',
      'simplerOperation',
    ],
  },
  cases: scenarios.map((scenario) => ({ scenario })),
  policies,
  reference: { offerIndex: 2, policyIndex: 0 },
} satisfies ScenarioSet

if (import.meta.main) {
  const comparison = compareScenarios(study, candidates)
  if (process.argv.includes('--json')) console.log(JSON.stringify(comparison, null, 2))
  else {
    console.log(
      'Adjusted AUD per two days at 25¢/stored kWh. Evening Wh above reserve at 20:00 local.',
    )
    console.table(
      comparison.offers.flatMap((offer) =>
        offer.policies.map(({ policy, runs, summary }) => ({
          plan: offer.evidence.planId,
          policy: policy.kind,
          ...Object.fromEntries(
            runs.map(({ scenarioId, result }) => [
              scenarioId,
              result.status === 'modelled' ? result.comparisonAUD : result.status,
            ]),
          ),
          tested: summary.coverage.modelled + '/' + summary.coverage.total,
          worstAUD: summary.range?.worst.comparisonAUD ?? '—',
          minEveningWh: summary.minimumEveningWh ?? '—',
        })),
      ),
    )
    console.log(
      'Winter on free-afternoon. Positive differences mean selective export costs more than scheduled charging.',
    )
    console.table(
      ['0.23', '0.25', undefined].map((value) => {
        const { offers } = compareScenarios(
          {
            ...study,
            cases: [{ scenario: { ...input.scenario, terminalValueAUDPerKWh: value } }],
            reference: { offerIndex: 1, policyIndex: 1 },
          },
          candidates,
        )
        const [scheduled, sale] = offers[1]!.policies.slice(1).map((p) => p.runs[0]!)
        const a = scheduled!.result
        const b = sale!.result
        return {
          storedAUDPerKWh: value ?? 'unknown',
          scheduledBill: 'bill' in a ? a.bill.totalAUD : '—',
          saleBill: 'bill' in b ? b.bill.totalAUD : '—',
          scheduledAdjusted: a.status === 'modelled' ? a.comparisonAUD : '—',
          saleAdjusted: b.status === 'modelled' ? b.comparisonAUD : '—',
          differenceAUD: sale!.differenceAUD ?? '—',
        }
      }),
    )
  }
}
