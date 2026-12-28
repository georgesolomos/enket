import { z } from 'zod'
import { dodoRevision, dodoPurchases, type DodoTerms } from '../home/catalogue.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import { standingCredit, type CreditCorrection, type Observation } from './credits.ts'
import { noonSchedule } from './windows.ts'

function imports(
  c: Observation['detail']['electricityContract'],
  i: Interpretation,
  controlled: boolean,
) {
  const { bands, issues, basis } = i.imports
  if (
    basis !== 'published' ||
    i.clock !== 'LOCAL' ||
    issues.length ||
    bands.some((b) => b.period !== 'P1D' || b.startDate !== '07-01' || b.endDate !== '06-30')
  )
    return null
  const schedule = noonSchedule(c, bands)
  if (!schedule) return null
  const { midnightTo6, peak, shoulderPrice, first, tail } = schedule
  const purchases = dodoPurchases.safeParse({
    midnightTo6,
    peak,
    shoulder: shoulderPrice,
    midday: first.unitPrice,
    unit: 'KWH',
  }).data
  if (!purchases) return null
  // A new block on the controlled version needs separate review.
  if (controlled && (first.volume !== undefined || tail)) return null
  return {
    purchases,
    freeWindow: {
      from: '12:00' as const,
      until: '15:00' as const,
      listedDailyKWh: first.volume === 24 ? (24 as const) : null,
      excessAUDPerKWh: tail?.unitPrice ?? null,
    },
  }
}

// Only the condition attached to the reviewed retailer slot can support
// both limits. Keep the listed rate visible if that wording changes.
const condition = z.tuple([
  z.object({
    description: z
      .string()
      .regex(
        /^(?:Retailer Feed-in Tariff - This plan is available to )?eligible small solar customers with a maximum 10kW panel size and an inverter system no greater than 10kW as part of an ongoing contract\.$/i,
      ),
  }),
])

/**
 * Match the exact circuit revision before applying a reviewed noon allowance. Keep export
 * equipment limits independent so an unresolved credit need not hide usable import terms.
 */
export function dodoTerms(
  o: Observation,
  controlledLoad: boolean,
  active: readonly CreditCorrection[],
  reviewedDigest: string | undefined,
): DodoTerms {
  const d = o.detail,
    c = d.electricityContract
  const i = interpret(d)
  const revision = dodoRevision(controlledLoad)
  const meterTypes = z
    .tuple([z.literal('Type 4'), z.literal('Type 4a')])
    .safeParse(c['meterTypes']).data
  if (
    d.planId !== revision.planId ||
    d.lastUpdated !== revision.lastUpdated ||
    d['effectiveFrom'] !== revision.effectiveFrom ||
    d['effectiveTo'] !== undefined ||
    !meterTypes ||
    c['eligibility'] !== undefined ||
    i.vpp.participation !== 'not-indicated'
  )
    throw Error('Unreviewed Dodo revision or requirements')
  const rates = imports(c, i, controlledLoad)
  return {
    family: 'dodo',
    controlledLoad,
    meterTypes,
    fairUseExampleKWh: null,
    purchases: rates?.purchases ?? null,
    freeWindow: rates
      ? {
          ...rates.freeWindow,
          reviewedSolarSharer: reviewedDigest === o.sha256,
        }
      : null,
    government: [],
    retailer: standingCredit(o, active, i.exports.basis === 'published'),
    creditLimits: condition.safeParse(c['solarFeedInTariff']).success
      ? { panelsKW: 10, inverterKW: 10 }
      : null,
  }
}
