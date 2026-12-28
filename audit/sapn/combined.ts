// Private June replay. A review identifies the export hypothesis only.
// The existing import checks independently decide whether a refill can be shown.
import { juneDiversion } from '../../src/home/midday.ts'
import { surplusKWh } from '../../src/home/surplus.ts'
import type { DiscoveryCapture } from '../discovery/population.ts'
import type { resetEvidence } from './resets.ts'
import { reviewedRevision, type Revision } from './revision.ts'
import { exportSchedule } from './surplus.ts'
import { batteryChargeReviews, type volumeEvidence } from './volume.ts'

const date = '2027-06-12'
export type CombinedReview = Revision & {
  product: 'three-for-free' | 'battery-charge' | '4free' | '4free-ev'
}
export const combinedReviews: readonly CombinedReview[] = [
  ...batteryChargeReviews,
  {
    product: 'three-for-free',
    distributor: 'SA Power Networks',
    endpoint: 'agl',
    planId: 'AGL1175228MRE2@EME',
    lastUpdated: '2026-12-09T04:45:24.881Z',
    sha256: '764a5976faf203a36a9e1f3e871957752334f8795b60e9ed66ddac1afbe7e148',
  },
  {
    product: 'three-for-free',
    distributor: 'SA Power Networks',
    endpoint: 'agl',
    planId: 'AGL1175233MRE2@EME',
    lastUpdated: '2026-12-09T04:45:16.513Z',
    sha256: '7117f91aeb230589ae1a618e7d66b1e591d0fdfd2c7b59f0549e88be5f5be9c7',
  },
  {
    product: 'three-for-free',
    distributor: 'SA Power Networks',
    endpoint: 'agl',
    planId: 'AGL1175234MRE3@EME',
    lastUpdated: '2026-12-09T04:45:16.263Z',
    sha256: '6cb6fcde2278786bf80e0e4c0b272d74e64ef3bc456824a353761ecc1db071cc',
  },
  {
    product: '4free',
    distributor: 'SA Power Networks',
    endpoint: 'flow-power',
    planId: 'FP11199364MRE1@EME',
    lastUpdated: '2026-09-30T14:05:55.819Z',
    sha256: '7f6d12064b1306ec95d775b54c06bb8b65b7027ecde45e48ed543b5eba484a5c',
  },
  {
    product: '4free-ev',
    distributor: 'SA Power Networks',
    endpoint: 'flow-power',
    planId: 'FP11199377MRE1@EME',
    lastUpdated: '2026-09-30T14:05:49.555Z',
    sha256: '45aed7de4512a6b3368e56fc6d6f30b8fc6b4060a64c2fb1dae2dd33691d6d8b',
  },
]

// Assume the same 1 kWh is already spare when the refill is held. Never
// treat these prices as permission to free up solar by buying grid energy.
function exportOnly(item: DiscoveryCapture, product: CombinedReview['product']) {
  const shape = product === '4free' || product === '4free-ev' ? 'flow' : product
  const schedule = exportSchedule(item, date, shape)
  if (!schedule) return null
  const { outsideAUDPerKWh, firstAUDPerKWh, tailAUDPerKWh } = schedule
  if (shape === 'three-for-free')
    return {
      schedule,
      balance: 'one-sale-only',
      cases: [
        {
          directAUDPerKWh: outsideAUDPerKWh,
          remainingWh: null,
          comparison: surplusKWh(outsideAUDPerKWh, { sampleAUDPerKWh: firstAUDPerKWh }),
        },
      ],
    }
  // Origin's descriptions give 3c for both off-peak and excess peak
  // exports. The structured 2c is off-peak only. No inferred 2c tail.
  const origin = shape === 'battery-charge'
  const tail = origin ? '0.03' : tailAUDPerKWh
  const direct = origin ? [outsideAUDPerKWh, '0.03'] : [outsideAUDPerKWh]
  return {
    schedule,
    balance: origin ? 'billing-period-average-10kWh-per-day' : 'daily-15kWh',
    assumedTailAUDPerKWh: tail,
    cases: direct.flatMap((directAUDPerKWh) =>
      [origin ? 1000 : 15000, 500, 0].map((remainingWh) => ({
        directAUDPerKWh,
        remainingWh,
        comparison: surplusKWh(directAUDPerKWh, {
          remainingWh,
          firstAUDPerKWh,
          tailAUDPerKWh: tail,
        }),
      })),
    ),
  }
}

export function combinedEvidence(
  item: DiscoveryCapture,
  at: string,
  {
    excluded,
    resets,
    volume,
  }: {
    excluded: boolean
    resets: ReturnType<typeof resetEvidence>
    volume: ReturnType<typeof volumeEvidence>
  },
  register: readonly CombinedReview[] = combinedReviews,
) {
  const p = item.offer.interpretation
  if (!p.freeImport.length || !p.timedExport.length) return null
  const review = reviewedRevision(item, 'MARKET', register)
  const product = review?.product ?? null
  const facts = {
    product,
    reviewedOn: review && '2026-12-27',
    importBasis: p.imports.basis,
    meterTypes: item.offer.constraints.meterTypes,
    exportOnly: product && exportOnly(item, product),
  }
  const hold = (reason: string) => ({ ...facts, reason, samples: null })
  if (!review) return hold('unreviewed')
  if (excluded) return hold('excluded')
  if (!facts.exportOnly) return hold('export-schedule')
  let from: '11:00' | '12:00', assumedDailyKWh: number
  if (product === 'three-for-free') {
    const allowance = resets?.samples?.withSolar.allowance
    if (!allowance || !('dailyKWh' in allowance)) return hold(resets?.reason ?? 'import-window')
    from = '12:00'
    assumedDailyKWh = allowance.dailyKWh
  } else if (product === 'battery-charge') {
    if (volume?.daily?.basis !== 'battery-charge') return hold(volume?.reason ?? 'import-window')
    from = '11:00'
    assumedDailyKWh = volume.daily.dailyKWh
  } else return hold('import-adjustment')
  const sample = (solarKW: number, usableKWh = 32) =>
    juneDiversion(
      { at, home: { postcode: '5000', battery: true, solar: true, solarKW, usableKWh } },
      { from, until: '15:00', assumedDailyKWh },
    )
  return {
    ...facts,
    reason: null,
    samples: { solar10: sample(10), solar5: sample(5), smallerBattery: sample(10, 15) },
  }
}

export function combinedCounts(rows: { combined: ReturnType<typeof combinedEvidence> }[]) {
  const group = rows.flatMap((r) => r.combined ?? [])
  return {
    records: group.length,
    exportComparisons: group.filter((r) => r.exportOnly).length,
    excluded: group.filter((r) => r.reason === 'excluded').length,
    conflictingHours: group.filter((r) => r.reason === 'conflicting-hours').length,
    withRefill10kW: group.filter((r) => r.samples?.solar10.evening).length,
    withRefill5kW: group.filter((r) => r.samples?.solar5.evening).length,
  }
}
