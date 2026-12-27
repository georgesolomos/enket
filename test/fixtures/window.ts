import { at, home } from '../../audit/sapn/pilot.ts'
import { studies, heating } from '../../audit/sapn/windows.ts'
import matrix from '../../audit/sapn/matrix.json' with { type: 'json' }
import { example, period } from '../../examples/opportunities.ts'
import { detail } from '../../src/ingest/source.ts'
import { normalise } from '../../src/offer.ts'

// Use the reduced source numbers and windows with a fictional identity.
// Never claim the private archive digest for a reconstructed test fixture.
const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
export function fixture(index = 0) {
  const study = structuredClone(studies[index]!)
  const row = matrix.rows.find((r) => r.planId === study.planId)!
  const capture = { endpoint: 'example', sha256: 'a'.repeat(64) }
  Object.assign(study, capture, { planId: example.planId, lastUpdated: example.lastUpdated })
  const band = (b: (typeof row)['imports' | 'exports'][number], key: string) => ({
    period: b.period,
    [key]: b.times?.map(([startTime, endTime]) => ({ startTime, endTime, days: [...days] })),
    rates: b.rates.map(({ unitPrice, measureUnit, volume }) => ({
      unitPrice,
      measureUnit,
      volume: volume ?? undefined,
    })),
  })
  const first = row.imports[0]!
  const data = detail.parse({
    ...example,
    effectiveFrom: row.effectiveFrom,
    electricityContract: {
      ...example.electricityContract,
      timeZone: row.clock,
      tariffPeriod: [
        {
          ...period,
          startDate: first.startDate,
          endDate: first.endDate,
          timeOfUseRates: row.imports.map((b) => band(b, 'timeOfUse')),
        },
      ],
      solarFeedInTariff: row.exports
        .filter((b) => b.times)
        .map((b) => ({
          startDate: b.startDate ?? undefined,
          endDate: b.endDate ?? undefined,
          tariffUType: 'timeVaryingTariffs',
          timeVaryingTariffs: [band(b, 'timeVariations')],
        })),
    },
  })
  const offer = normalise(data)
  const reward = row.unverifiedTerms.find((t) => t.kind === 'inclusive-export')
  if (reward)
    offer.interpretation.unverifiedTerms.push({
      kind: 'inclusive-export',
      path: reward.path,
      fromLocal: reward.fromLocal,
      toLocal: reward.toLocal,
      centsPerKWh: reward.centsPerKWh!,
      dailyKWh: reward.dailyKWh!,
    })
  return { study, candidate: { offer, capture } }
}
export const windowDate = '2026-12-26'

export function createWindowInput() {
  return structuredClone({ at, profile: home, date: windowDate, day: heating })
}
