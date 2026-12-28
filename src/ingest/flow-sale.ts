import { z } from 'zod'
import { flowSaleReview } from '../home/access.ts'
import { interpret } from '../interpret/rules.ts'
import { adjustedRequirements, freeWindow } from './adjusted.ts'
import type { Selection } from './catalogue.ts'
import type { Observation } from './credits.ts'
import { daily, timed } from './windows.ts'

const bands = z.array(z.union([timed('P1D').element, timed('P1Y').element])).length(3)

export function flowSaleTerms({ detail, sha256, scope }: Observation, s: Selection) {
  const rule = flowSaleReview(scope)
  if (!rule || s.marketTermsSha256 !== sha256 || s.eveningOrder !== 'volume-first')
    throw Error('Unreviewed Flow sale terms or order')
  const c = detail.electricityContract
  const i = interpret(detail)
  const usage = c['pricingModel']
  if (
    usage !== rule.usage ||
    c.tariffPeriod.length !== 1 ||
    c.tariffPeriod[0]!['timeZone'] !== undefined ||
    c.tariffPeriod[0]!.rateBlockUType !==
      (usage === 'TIME_OF_USE' ? 'timeOfUseRates' : 'singleRate') ||
    i.clock !== 'LOCAL' ||
    i.exports.basis !== 'published' ||
    i.vpp.participation !== 'not-indicated' ||
    (!rule.vehicle && (s.accessReview || c['eligibility'] !== undefined))
  )
    throw Error('Unreviewed Flow sale access or pricing')

  // Recheck the OTHER wording independently, even on the sale-only route.
  const requires = rule.vehicle
    ? adjustedRequirements(detail, rule.four ? 'flow-4free' : 'happy-hour', s.accessReview).requires
    : rule.closed
      ? ['existing-customer']
      : []
  const window = rule.four ? freeWindow(c, i.unverifiedTerms) : null
  if (rule.four && !window) throw Error('Unreviewed Flow charging limits')

  // Each period belongs to its own block. Repeating hours indicate
  // successive rates only under the exact reviewed description.
  const blocks = bands.parse(c['solarFeedInTariff']).map((b) => b.timeVaryingTariffs[0])
  const evening = blocks.filter((b) => daily(b.timeVariations, '17:30-21:29'))
  const first = evening.find((b) => b.rates[0].volume === 15)
  const tail = evening.find((b) => b.rates[0].volume === undefined)
  const outside = blocks.find(
    (b) => daily(b.timeVariations, '21:30-17:29') && b.rates[0].volume === undefined,
  )
  if (!first || !tail || !outside) throw Error('Unreviewed Flow sale schedule')
  return {
    product: rule.product,
    offerType: detail['type'],
    usage,
    meterTypes: c['meterTypes'],
    requires,
    joinBy: rule.plus ? '2026-12-31' : null,
    importBasis: i.imports.basis,
    freeWindow: window ? { ...window, hourlyCarry: false, status: 'unverified' } : null,
    retailer: {
      basis: 'timed',
      clock: i.clock,
      days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      from: '17:30',
      until: '21:30',
      firstPeriod: first.period,
      tailPeriod: tail.period,
      outsidePeriod: outside.period,
      dailyOrder: s.eveningOrder,
      firstKWh: first.rates[0].volume,
      firstAUDPerKWh: first.rates[0].unitPrice ?? null,
      tailAUDPerKWh: tail.rates[0].unitPrice ?? null,
      outsideAUDPerKWh: outside.rates[0].unitPrice ?? null,
    },
  }
}
