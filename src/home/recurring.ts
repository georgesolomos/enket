import type { Offer } from './catalogue.ts'
import { recurringAccess } from './access.ts'
import { aud, dodoAllowance, quantity } from './day.ts'
import { recurringCosts, type RecurringContext } from './season.ts'

const held = (reasons: string[]) => ({ status: 'held' as const, reasons })
const indicative = (value: string) => ({ status: 'indicative' as const, value })
type Season = ReturnType<typeof recurringCosts>['summer']

// Convert exact totals to daily examples only after annual costs and
// the inputs to the Free 4 comparison have been determined.
function summary(v: Offer, values: Season, eveningIncentive: boolean) {
  const { count, timer, total, holds, saleHolds } = values
  const dailyAUD = (value: bigint | null) => (value === null ? null : aud(value, count))
  const adjusted = 'importBasis' in v
  const timed = v.retailer.basis === 'timed'
  const singleWindow = 'pricing' in v.retailer
  const hero = v.family === 'zerohero'
  const flow = (value: bigint) => (values.missingFlows ? null : quantity(value, count))
  return {
    days: count,
    ...(timer && v.family === 'solarmax'
      ? {
          adelaideWindows: {
            free: v.freeWindow ? timer.windows.free : null,
            evening: v.retailer.evening ? timer.windows.evening : null,
          },
        }
      : {}),
    ...(v.family === 'agl-rewards'
      ? {
          middayChargeKWh: flow(values.middayCharge),
          overnightChargeKWh: flow(values.paidCharge - values.middayCharge),
        }
      : {}),
    ...(v.family === 'origin' || v.family === 'agl-rewards'
      ? {
          peakDemandKWh: v.purchases ? flow(values.peakDemand) : null,
          peakGridKWh: flow(values.peakGrid),
        }
      : {}),
    ...(v.family === 'dodo' ? { beforeNoonHouseKWh: quantity(values.beforeNoonHouse, count) } : {}),
    freeHouseKWh: flow(values.freeHouse),
    freeChargeKWh: flow(values.freeCharge),
    paidChargeKWh: adjusted ? null : flow(values.paidCharge),
    deliveredKWh: flow(values.delivered),
    directSolarKWh: saleHolds.size ? null : quantity(values.direct, count),
    availableStoredSolarKWh: timed && !values.excluded ? quantity(values.available, count) : null,
    storedSolarKWh: timed && !saleHolds.size ? quantity(values.stored, count) : null,
    eveningCreditAUD: !timed
      ? null
      : saleHolds.size
        ? held([...saleHolds])
        : {
            ...indicative(aud(values.evening, count)),
            assumptions: hero
              ? ['eligible-stored-solar', eveningIncentive ? 'inclusive-incentive' : 'base-only']
              : singleWindow
                ? ['eligible-stored-solar', 'single-per-window']
                : ['eligible-stored-solar', 'daily-tiers'],
          },
    ...(hero ? { lowImportRewardAUD: dailyAUD(values.reward) } : {}),
    ...(v.family === 'four4free' ? { paymentDiscountAUD: dailyAUD(values.discount) } : {}),
    purchasesAUD: dailyAUD(values.purchases),
    supplyAUD: dailyAUD(values.supply),
    ...(timer || singleWindow
      ? {
          daytimeCreditAUD: saleHolds.size ? null : dailyAUD(values.daytime),
          displacedCreditAUD: dailyAUD(values.displaced),
        }
      : {}),
    creditAUD: dailyAUD(values.exports),
    netAUD: total === null ? held([...holds]) : indicative(aud(total, count)),
  }
}

export function evaluate<T extends Offer>(v: T, context: RecurringContext) {
  const { q, date } = context
  const { checks, exclusions, annualHolds } = recurringAccess(v, q.home)
  const { summer, winter, annual, holds, percent, credit } = recurringCosts(
    v,
    context,
    exclusions,
    annualHolds,
  )
  return {
    annual,
    winter: winter.total,
    result: {
      facts: v,
      ...(v.family === 'dodo' ? { solarSharer: dodoAllowance(v, date) } : {}),
      checks,
      eligibility: exclusions.length ? 'excluded' : 'needs-confirmation',
      exclusions,
      exportOrigin: v.retailer.basis === 'timed' ? 'stored-solar-and-direct' : 'direct-solar-only',
      ...(v.family === 'zerohero'
        ? { retailerControlPermission: 'unknown', rewardEligibility: 'unknown' }
        : {}),
      ...(v.family === 'four4free'
        ? { paymentDiscountPercent: percent, discountEligibility: 'unknown' }
        : {}),
      ...(v.family === 'agl-rewards' ? { assumedClock: 'LOCAL' } : {}),
      ...(v.family === 'solarmax'
        ? { assumedClock: q.solarMaxClock, resetAssumption: 'contract-midnight' }
        : {}),
      gridPermission: 'unknown',
      storedExportPermission: 'unknown',
      directSolarRate: credit,
      summer: summary(v, summer, q.zerohero.eveningIncentive),
      winter: summary(v, winter, q.zerohero.eveningIncentive),
      annualAUD: annual === null ? held([...holds]) : indicative(aud(annual)),
    },
  }
}
