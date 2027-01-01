import { z } from 'zod'
import { flowSaleReview } from '../home/pilot-access.ts'
import { interpret } from '../interpret/rules.ts'
import { adjustedRequirements, freeWindow } from './adjusted.ts'
import type { Selection } from './catalogue.ts'
import type { Observation } from './credits.ts'
import { daily, timed } from './windows.ts'

// The sale-only reviews in audit/sapn/sales.md cover two coincident
// evening rates and one outside rate. Keep each period label intact.
// Only Happy Hour Plus has the trial enrolment cutoff.
const trialJoinBy = '2026-12-31'
const firstTierKWh = 15
const bands = z.array(z.union([timed('P1D').element, timed('P1Y').element])).length(3)

function checkSaleAccess(
  detail: Observation['detail'],
  terms: ReturnType<typeof interpret>,
  rule: NonNullable<ReturnType<typeof flowSaleReview>>,
  selection: Selection,
) {
  const contract = detail.electricityContract
  const usage = contract['pricingModel']
  const [period] = contract.tariffPeriod
  const expectedBlock = usage === 'TIME_OF_USE' ? 'timeOfUseRates' : 'singleRate'
  const matchesUsage =
    usage === rule.usage &&
    contract.tariffPeriod.length === 1 &&
    period!['timeZone'] === undefined &&
    period!.rateBlockUType === expectedBlock

  const publishedLocal = terms.clock === 'LOCAL' && terms.exports.basis === 'published'
  const extraAccess = selection.accessReview || contract['eligibility'] !== undefined
  const supportedAccess =
    terms.vpp.participation === 'not-indicated' && (rule.vehicle || !extraAccess)
  if (!matchesUsage || !publishedLocal || !supportedAccess)
    throw Error('Unreviewed Flow sale access or pricing')

  return usage
}

/** Require the reviewed block order even when only one export tier would be used. */
export function flowSaleTerms({ detail, sha256, scope }: Observation, selection: Selection) {
  const rule = flowSaleReview(scope)
  if (!rule || selection.marketTermsSha256 !== sha256 || selection.eveningOrder !== 'volume-first')
    throw Error('Unreviewed Flow sale terms or order')
  const contract = detail.electricityContract
  const terms = interpret(detail)
  const usage = checkSaleAccess(detail, terms, rule, selection)
  // Recheck the OTHER wording independently, even on the sale-only route.
  let requires: readonly string[] = rule.closed ? ['existing-customer'] : []
  if (rule.vehicle) {
    const family = rule.four ? 'flow-4free' : 'happy-hour'
    requires = adjustedRequirements(detail, family, selection.accessReview).requires
  }
  const window = rule.four ? freeWindow(contract, terms.unverifiedTerms) : null
  if (rule.four && !window) throw Error('Unreviewed Flow charging limits')

  // Each period belongs to its own block. Repeating hours indicate
  // successive rates only under the exact reviewed description.
  const blocks = bands.parse(contract['solarFeedInTariff']).map((b) => b.timeVaryingTariffs[0])
  const evening = blocks.filter((b) => daily(b.timeVariations, '17:30-21:29'))
  const first = evening.find((b) => b.rates[0].volume === firstTierKWh)
  const tail = evening.find((b) => b.rates[0].volume === undefined)
  const outside = blocks.find(
    (b) => daily(b.timeVariations, '21:30-17:29') && b.rates[0].volume === undefined,
  )
  if (!first || !tail || !outside) throw Error('Unreviewed Flow sale schedule')
  return {
    product: rule.product,
    offerType: detail['type'],
    usage,
    meterTypes: contract['meterTypes'],
    requires,
    joinBy: rule.plus ? trialJoinBy : null,
    importBasis: terms.imports.basis,
    freeWindow: window ? { ...window, hourlyCarry: false, status: 'unverified' } : null,
    retailer: {
      basis: 'timed',
      clock: terms.clock,
      days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      from: '17:30',
      until: '21:30',
      firstPeriod: first.period,
      tailPeriod: tail.period,
      outsidePeriod: outside.period,
      dailyOrder: selection.eveningOrder,
      firstKWh: first.rates[0].volume,
      firstAUDPerKWh: first.rates[0].unitPrice ?? null,
      tailAUDPerKWh: tail.rates[0].unitPrice ?? null,
      outsideAUDPerKWh: outside.rates[0].unitPrice ?? null,
    },
  }
}
