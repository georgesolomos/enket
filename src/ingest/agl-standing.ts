import { z } from 'zod'
import {
  aglMeters,
  aglStandingRevision,
  annualBlocks,
  equalAnnualPrice,
  flatPurchases,
  type AglStandingTerms,
} from '../home/catalogue.ts'
import { missingUnit } from '../interpret/bands.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import { standingCredit, type CreditCorrection, type Observation } from './credits.ts'

function blocks({ basis, issues, bands }: Interpretation['imports']) {
  const [band] = bands
  if (
    basis !== 'published' ||
    issues.some((issue) => issue.reason !== missingUnit) ||
    !band ||
    band.windows ||
    band.startDate !== '07-01' ||
    band.endDate !== '06-30' ||
    band.period !== 'P1Y' ||
    band.rates.length !== 2
  )
    return null
  const first = band.rates[0]!,
    tail = band.rates[1]!
  if (tail.volume !== undefined) return null
  return (
    annualBlocks.safeParse({
      firstKWh: first.volume,
      firstAUDPerKWh: first.unitPrice,
      tailAUDPerKWh: tail.unitPrice,
      unit: first.measureUnit && tail.measureUnit ? 'KWH' : 'assumed-KWH',
    }).data ?? null
  )
}

// Only the reviewed optional 100% add-on can be left out of this example.
const option = z.tuple([
  z.object({
    type: z.literal('FIXED_PER_UNIT'),
    scheme: z.literal('GREENPOWER'),
    tiers: z.tuple([z.object({ amount: z.literal('0.011'), percentGreen: z.literal('1.0') })]),
  }),
])

/**
 * Project the reviewed standing offer. A repeating day can use one import price only when
 * both annual blocks agree and the optional GreenPower charge can be excluded.
 */
export function aglStandingTerms(
  o: Observation,
  active: readonly CreditCorrection[],
): AglStandingTerms {
  const contract = o.detail.electricityContract
  const terms = interpret(o.detail)
  const revision = aglStandingRevision.safeParse(o.scope).data
  const meterTypes = aglMeters.safeParse(contract['meterTypes']).data
  if (
    !revision ||
    !meterTypes ||
    contract['eligibility'] !== undefined ||
    terms.vpp.participation !== 'not-indicated'
  )
    throw Error('Unreviewed AGL Standing Offer revision or requirements')

  const period = contract.tariffPeriod[0]!
  const localFlat =
    terms.clock === 'LOCAL' &&
    contract.tariffPeriod.length === 1 &&
    period['timeZone'] === undefined &&
    period['demandCharges'] === undefined &&
    period['timeOfUseRates'] === undefined
  const tariff = localFlat ? blocks(terms.imports) : null
  const greenPower = option.safeParse(contract['greenPowerCharges']).success
    ? ({ audPerKWh: '0.011', treatment: 'excluded' } as const)
    : null
  const singleRate = tariff && greenPower && equalAnnualPrice(tariff)
  const purchases = singleRate ? flatPurchases(tariff.firstAUDPerKWh, tariff.unit) : null

  return {
    ...revision,
    family: 'agl-standing',
    controlledLoad: false,
    meterTypes,
    fairUseExampleKWh: null,
    annualBlocks: tariff,
    greenPower,
    purchases,
    retailer: standingCredit(o, active, terms.exports),
    government: [],
  }
}
