import { z } from 'zod'
import type { Four4freeTerms } from '../home/catalogue.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import type { Detail } from './source.ts'
import { globirdImports, tieredFeed, type EveningOrder } from './windows.ts'

type Contract = Detail['electricityContract']
type Retailer = Four4freeTerms['retailer']
// Adelaide FOUR4FREE, audit/sapn/revisions.md. The circuit variants
// have distinct update instants even though the general rates coincide.
const general = { planId: 'GLO1221670MRE1@EME', lastUpdated: '2026-11-29T14:05:28.707Z' }
const separateCircuit = { planId: 'GLO1221671MRE1@EME', lastUpdated: '2026-11-29T14:05:28.709Z' }

// These reviews distinguish the annual source label from the daily
// export wording. The purchase allowance is verified independently.
const feedBands = tieredFeed('P1Y', 30, '16:00-22:59', '23:00-23:59')
const discounts = z.array(z.looseObject({ category: z.string() }))
const conditional = z.object({
  type: z.literal('CONDITIONAL'),
  methodUType: z.literal('percentOfBill'),
  percentOfBill: z.object({ rate: z.string() }),
  description: z.string(),
})

// The category alone doesn't say which charges qualify or whether a late
// direct debit earns anything. Require the whole supported condition once.
function payment(c: Contract): Four4freeTerms['payment'] {
  const entries = discounts.safeParse(c['discounts']).data ?? []
  function matches(category: string, rate: string, wording: RegExp) {
    const terms = entries.filter((d) => d.category === category)
    const term = conditional.safeParse(terms[0]).data
    return terms.length === 1 && term?.percentOfBill.rate === rate && wording.test(term.description)
  }
  return {
    basis: 'gross-supply-and-usage',
    onTimePercent: matches(
      'PAY_ON_TIME',
      '0.02',
      /^(?:you will receive )?2% discount off usage & supply charges when you pay your bill on-time$/i,
    )
      ? 2
      : null,
    additionalOnTimeDebitPercent: matches(
      'DIRECT_DEBIT',
      '0.01',
      /^(?:you will receive )?1% discount off usage & supply charges when you pay your bill on-time by direct debit$/i,
    )
      ? 1
      : null,
  }
}

// The listed zero band stops at midnight. Only the separate wording
// supports extending it to daytime in this example. P1Y remains visible.
function feed(c: Contract, i: Interpretation, order: EveningOrder): Retailer {
  const result: Retailer = {
    basis: 'timed',
    listedPeriod: null,
    listedOutside: null,
    outsideAUDPerKWh: null,
    evening: null,
  }
  if (i.clock !== 'LOCAL' || i.exports.basis !== 'published') return result
  const bands = feedBands(c)
  if (!bands) return result
  const clause = (text: string) =>
    text.replace(/^GloBird feed-in /i, '').replace(/ \(incl\. GST if any\)\.$/i, '.')
  result.listedPeriod = 'P1Y'
  if (bands.outside) {
    const { audPerKWh, description } = bands.outside
    result.listedOutside = { from: '23:00', until: '24:00', audPerKWh }
    if (/^for all other time\.$/i.test(clause(description))) result.outsideAUDPerKWh = audPerKWh
  }
  if (bands.evening) {
    const { first, tail } = bands.evening
    const dailyWording =
      /^for the first 30\s*kWh\/day between 4pm and 11pm\.$/i.test(clause(first.description)) &&
      /^for export over 30\s*kWh\/day between 4pm and 11pm\.$/i.test(clause(tail.description))
    result.evening = {
      from: '16:00',
      until: '23:00',
      firstKWh: 30,
      firstAUDPerKWh: first.unitPrice ?? null,
      tailAUDPerKWh: tail.unitPrice ?? null,
      dailyOrder: dailyWording ? order : null,
    }
  }
  return result
}

/**
 * Match the circuit revision before interpreting the shared free period, payment discounts
 * and export tiers. A sign-up note cannot establish a recurring discount.
 */
export function four4freeTerms(
  d: Detail,
  controlledLoad: boolean,
  order: EveningOrder,
  signupNote: Four4freeTerms['signupNote'],
): Four4freeTerms {
  const c = d.electricityContract
  const i = interpret(d)
  const revision = controlledLoad ? separateCircuit : general
  if (
    d.planId !== revision.planId ||
    d.lastUpdated !== revision.lastUpdated ||
    !z.tuple([z.literal('Type 4')]).safeParse(c['meterTypes']).success ||
    c['eligibility'] !== undefined ||
    i.vpp.participation !== 'not-indicated'
  )
    throw Error('Unreviewed FOUR4FREE revision or requirements')
  const rates = globirdImports(c, i, '11:00')
  return {
    family: 'four4free',
    controlledLoad,
    fairUseExampleKWh: null,
    government: [],
    purchases: rates?.purchases ?? null,
    freeWindow: rates
      ? {
          from: '11:00',
          until: '15:00',
          listedDailyKWh: rates.volume === 30 ? 30 : null,
          excessAUDPerKWh: rates.excessAUDPerKWh,
        }
      : null,
    payment: payment(c),
    signupNote,
    retailer: feed(c, i, order),
  }
}
