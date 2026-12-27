import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { dodoRevision, dodoPurchases, type DodoTerms } from '../home/catalogue.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import { standingCredit, type CreditCorrection, type Observation } from './credits.ts'
import { daily, singleRate } from './windows.ts'

function imports({ bands, issues, basis }: Interpretation['imports'], controlled: boolean) {
  if (
    basis !== 'published' ||
    issues.length ||
    bands.length !== 4 ||
    bands.some((b) => b.period !== 'P1D' || b.startDate !== '07-01' || b.endDate !== '06-30')
  )
    return null
  const noon = bands.find((b) => daily(b.windows, '12:00-14:59'))?.rates
  if (!noon || noon.length > 2 || noon[1]?.volume !== undefined) return null
  const purchases = dodoPurchases.safeParse({
    midnightTo6: singleRate(bands, '00:00-05:59'),
    peak: singleRate(bands, '06:00-09:59', '16:00-23:59'),
    shoulder: singleRate(bands, '10:00-11:59', '15:00-15:59'),
    midday: noon[0]!.unitPrice,
    unit: 'KWH',
  }).data
  if (!purchases || (noon[1] && noon[1].unitPrice !== purchases.shoulder)) return null
  // A new block on the controlled version needs separate review.
  if (controlled && (noon[0]!.volume !== undefined || noon[1])) return null
  return {
    purchases,
    freeWindow: {
      from: '12:00' as const,
      until: '15:00' as const,
      listedDailyKWh: noon[0]!.volume === 24 ? (24 as const) : null,
      excessAUDPerKWh: noon[1]?.unitPrice ?? null,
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
  const period = c.tariffPeriod[0]!
  const rates =
    i.clock === 'LOCAL' &&
    c.tariffPeriod.length === 1 &&
    period['timeZone'] === undefined &&
    period['demandCharges'] === undefined &&
    period['singleRate'] === undefined
      ? imports(i.imports, controlledLoad)
      : null
  return {
    family: 'dodo',
    controlledLoad,
    meterTypes,
    fairUseExampleKWh: null,
    purchases: rates?.purchases ?? null,
    freeWindow: rates
      ? {
          ...rates.freeWindow,
          reviewedSolarSharer:
            reviewedDigest === o.sha256 &&
            ['type', 'effectiveFrom', 'effectiveTo', 'geography'].every((key) =>
              isDeepStrictEqual(o.listing[key], d[key]),
            ),
        }
      : null,
    government: [],
    retailer: standingCredit(o, active, i.exports.basis === 'published'),
    creditLimits: condition.safeParse(c['solarFeedInTariff']).success
      ? { panelsKW: 10, inverterKW: 10 }
      : null,
  }
}
