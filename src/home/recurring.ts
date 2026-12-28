import type { Offer } from './catalogue.ts'
import { recurringAccess } from './access.ts'
import { aud, dodoAllowance, quantity } from './day.ts'
import { recurringCosts, type RecurringContext } from './season.ts'

const held = (reasons: string[]) => ({ status: 'held' as const, reasons })
const indicative = (value: string) => ({ status: 'indicative' as const, value })
type Season = ReturnType<typeof recurringCosts>['summer']

function chargingSummary(offer: Offer, values: Season) {
  const { count, timer } = values
  const flow = (value: bigint) => (values.missingFlows ? null : quantity(value, count))
  return {
    ...(timer && offer.family === 'solarmax'
      ? {
          adelaideWindows: {
            free: offer.freeWindow ? timer.windows.free : null,
            evening: offer.retailer.evening ? timer.windows.evening : null,
          },
        }
      : {}),
    ...(offer.family === 'agl-rewards'
      ? {
          middayChargeKWh: flow(values.middayCharge),
          overnightChargeKWh: flow(values.paidCharge - values.middayCharge),
        }
      : {}),
    ...(offer.family === 'origin' || offer.family === 'agl-rewards'
      ? {
          peakDemandKWh: offer.purchases ? flow(values.peakDemand) : null,
          peakGridKWh: flow(values.peakGrid),
        }
      : {}),
    ...(offer.family === 'dodo'
      ? { beforeNoonHouseKWh: quantity(values.beforeNoonHouse, count) }
      : {}),
    freeHouseKWh: flow(values.freeHouse),
    freeChargeKWh: flow(values.freeCharge),
    paidChargeKWh: 'importBasis' in offer ? null : flow(values.paidCharge),
    deliveredKWh: flow(values.delivered),
  }
}

/**
 * Only timed exports have an evening credit. Preserve a held credit and
 * its reasons even when the physical storage capacity can be shown.
 */
function eveningCredit(offer: Offer, values: Season, eveningIncentive: boolean) {
  if (offer.retailer.basis !== 'timed') return null
  if (values.saleHolds.size) return held([...values.saleHolds])

  let basis = 'daily-tiers'
  if (offer.family === 'zerohero') basis = eveningIncentive ? 'inclusive-incentive' : 'base-only'
  else if ('pricing' in offer.retailer) basis = 'single-per-window'
  return {
    ...indicative(aud(values.evening, values.count)),
    assumptions: ['eligible-stored-solar', basis],
  }
}

/** Convert exact seasonal totals to mean daily AC kWh and AUD for display. */
function summary(offer: Offer, values: Season, eveningIncentive: boolean) {
  const { count, timer, total, holds, saleHolds } = values
  const dailyAUD = (value: bigint | null) => (value === null ? null : aud(value, count))
  const timed = offer.retailer.basis === 'timed'
  return {
    days: count,
    ...chargingSummary(offer, values),
    directSolarKWh: saleHolds.size ? null : quantity(values.direct, count),
    availableStoredSolarKWh: timed && !values.excluded ? quantity(values.available, count) : null,
    storedSolarKWh: timed && !saleHolds.size ? quantity(values.stored, count) : null,
    eveningCreditAUD: eveningCredit(offer, values, eveningIncentive),
    ...(offer.family === 'zerohero' ? { lowImportRewardAUD: dailyAUD(values.reward) } : {}),
    ...(offer.family === 'four4free' ? { paymentDiscountAUD: dailyAUD(values.discount) } : {}),
    purchasesAUD: dailyAUD(values.purchases),
    supplyAUD: dailyAUD(values.supply),
    ...(timer || 'pricing' in offer.retailer
      ? {
          daytimeCreditAUD: saleHolds.size ? null : dailyAUD(values.daytime),
          displacedCreditAUD: dailyAUD(values.displaced),
        }
      : {}),
    creditAUD: dailyAUD(values.exports),
    netAUD: total === null ? held([...holds]) : indicative(aud(total, count)),
  }
}

// Paid refills serve only the home. Changing the offer of spare solar
// affects export credits alone, including the daytime credit given up.
function exportInputs({ total, exports, examples }: Season) {
  if (total === null || exports === null) return null
  return { beforeExports: total + exports, months: examples }
}

/**
 * Compare one recurring offer or quote. Keep exact annual and seasonal totals
 * for ranking before formatting the household result. An indicative amount
 * still requires confirmation of eligibility and site permissions.
 */
export function evaluate<T extends Offer>(offer: T, context: RecurringContext) {
  const { request, date } = context
  const { checks, exclusions, annualHolds } = recurringAccess(offer, request.home)
  const { summer, winter, annual, holds, percent, credit } = recurringCosts(
    offer,
    context,
    exclusions,
    annualHolds,
  )
  return {
    annual,
    exportSeasons: { summer: exportInputs(summer), winter: exportInputs(winter) },
    summer: summer.total,
    winter: winter.total,
    result: {
      facts: offer,
      ...(offer.family === 'dodo' ? { solarSharer: dodoAllowance(offer, date) } : {}),
      checks,
      eligibility: exclusions.length ? 'excluded' : 'needs-confirmation',
      exclusions,
      exportOrigin:
        offer.retailer.basis === 'timed' ? 'stored-solar-and-direct' : 'direct-solar-only',
      ...(offer.family === 'zerohero'
        ? { retailerControlPermission: 'unknown', rewardEligibility: 'unknown' }
        : {}),
      ...(offer.family === 'four4free'
        ? { paymentDiscountPercent: percent, discountEligibility: 'unknown' }
        : {}),
      ...(offer.family === 'agl-rewards' ? { assumedClock: 'LOCAL' } : {}),
      ...(offer.family === 'solarmax'
        ? { assumedClock: request.solarMaxClock, resetAssumption: 'contract-midnight' }
        : {}),
      gridPermission: 'unknown',
      storedExportPermission: 'unknown',
      directSolarRate: credit,
      summer: summary(offer, summer, request.zerohero.eveningIncentive),
      winter: summary(offer, winter, request.zerohero.eveningIncentive),
      annualAUD: annual === null ? held([...holds]) : indicative(aud(annual)),
    },
  }
}
