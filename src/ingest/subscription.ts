import { z } from 'zod'
import { extract, windows } from '../interpret/bands.ts'
import type { Observation } from './credits.ts'
import { requiresSystems, singleRate } from './windows.ts'

const timedCircuit = z
  .array(
    z.object({
      rateBlockUType: z.literal('timeOfUseRates'),
      timeOfUseRates: z.array(z.object({ timeOfUse: windows })).length(1),
    }),
  )
  .length(3)

// The archived wording alone does not establish mandatory VPP control.
// Require the full capture reviewed against the special conditions, even
// when a refreshed listing still has the same ID and all-day zero rates.
export function subscriptionTerms(
  { detail, sha256 }: Observation,
  controlledLoad: boolean,
  reviewedSha256: string | undefined,
) {
  if (sha256 !== reviewedSha256) throw Error('Unreviewed subscription evidence')
  const c = detail.electricityContract
  const period = c.tariffPeriod[0]!
  const { bands, issues } = extract(c, 'import')
  if (
    !requiresSystems(c, 'OTHER') ||
    c.tariffPeriod.length !== 1 ||
    period['startDate'] !== '01-01' ||
    period['endDate'] !== '12-31' ||
    period['timeZone'] !== undefined ||
    period['singleRate'] !== undefined ||
    period['demandCharges'] !== undefined ||
    issues.length ||
    bands.length !== 3 ||
    bands.some((b) => b.period !== 'P1D') ||
    singleRate(bands, '06:00-09:59', '15:00-00:59') !== '0.00' ||
    singleRate(bands, '01:00-05:59') !== '0.00' ||
    singleRate(bands, '10:00-14:59') !== '0.00'
  )
    throw Error('Unreviewed subscription requirements or schedule')

  return {
    family: 'managed-subscription',
    offerType: detail['type'],
    controlledLoad,
    timedControlledLoadBlocks: controlledLoad ? timedCircuit.parse(c['controlledLoad']).length : 0,
    meterTypes: c['meterTypes'],
    requires: ['solar', 'battery', 'smart-meter'],
    listedClock: c['timeZone'],
    listedZeroBands: bands.length,
    purchases: null,
    subscription: {
      feePeriod: 'weekly',
      gridAllowance: 'monthly',
      includesVppCharging: true,
      carryForward: 'until-anniversary',
      fairUseBufferPercent: 20,
    },
    vpp: {
      participation: 'required',
      retailerControl: 'required',
      retailerActions: ['grid-charge', 'pause', 'export'],
      backupReserve: 'confirm-for-system',
      selfScheduling: false,
    },
  }
}
