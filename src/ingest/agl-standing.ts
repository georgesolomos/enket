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
  const d = o.detail,
    c = d.electricityContract
  const i = interpret(d)
  const revision = aglStandingRevision.safeParse(o.scope).data
  const meterTypes = aglMeters.safeParse(c['meterTypes']).data
  if (
    !revision ||
    !meterTypes ||
    c['eligibility'] !== undefined ||
    i.vpp.participation !== 'not-indicated'
  )
    throw Error('Unreviewed AGL Standing Offer revision or requirements')

  const period = c.tariffPeriod[0]!
  const b =
    i.clock === 'LOCAL' &&
    c.tariffPeriod.length === 1 &&
    period['timeZone'] === undefined &&
    period['demandCharges'] === undefined &&
    period['timeOfUseRates'] === undefined
      ? blocks(i.imports)
      : null
  const greenPower = option.safeParse(c['greenPowerCharges']).success
    ? ({ audPerKWh: '0.011', treatment: 'excluded' } as const)
    : null
  return {
    ...revision,
    family: 'agl-standing',
    controlledLoad: false,
    meterTypes,
    fairUseExampleKWh: null,
    annualBlocks: b,
    greenPower,
    purchases:
      b && greenPower && equalAnnualPrice(b) ? flatPurchases(b.firstAUDPerKWh, b.unit) : null,
    retailer: standingCredit(o, active, i.exports.basis === 'published'),
    government: [],
  }
}
