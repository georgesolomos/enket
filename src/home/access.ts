import type { Offer } from './catalogue.ts'
import type { HomeRequest } from './day.ts'

// Historical Adelaide access reviews only. Matching a row grants neither
// selection nor tier order. Check enrolment separately from equipment.
const equipment = ['solar', 'battery', 'smart-meter'] as const
const ev = [...equipment, 'ev'] as const
const closedEV = [...ev, 'existing-customer'] as const
const revisions = [
  ['FP11199378MRE1@EME', '2026-09-30T14:05:50.178Z', 'flow-4free', 'TIME_OF_USE', equipment],
  ['FP11199048MRE2@EME', '2026-11-25T01:00:32.614Z', 'happy-hour', 'TIME_OF_USE', equipment],
  ['FP11199047MRE2@EME', '2026-11-25T01:00:32.378Z', 'happy-hour', 'SINGLE_RATE', equipment],
  ['FP11199377MRE1@EME', '2026-09-30T14:05:49.555Z', 'flow-4free', 'TIME_OF_USE', ev],
  ['FP11199062MRE2@EME', '2026-11-25T01:00:32.476Z', 'happy-hour', 'TIME_OF_USE', closedEV],
  ['FP11199061MRE2@EME', '2026-11-25T01:00:32.214Z', 'happy-hour', 'SINGLE_RATE', closedEV],
] as const

/**
 * Return the equipment and enrolment requirements only for a unique reviewed revision. A
 * changed import model or product family invalidates the match.
 */
export function adjustedAccess(v: {
  planId: string
  lastUpdated: string
  family: string
  usage: string
}) {
  const [row, duplicate] = revisions.filter(
    ([id, updated]) => v.planId === id && v.lastUpdated === updated,
  )
  if (!row || duplicate) return undefined
  const [, , family, usage, requirements] = row
  return v.family === family && v.usage === usage ? requirements : undefined
}

const adjustedChecks = [
  'smart-meter',
  'direct-debit',
  'other-conditions',
  'stored-solar-rights',
  'daily-tiers',
  'market-adjustment',
]

const productChecks: Record<Offer['family'], readonly string[]> = {
  anytime: [],
  'agl-standing': [],
  free4: [],
  'happy-hour': adjustedChecks,
  'flow-4free': [...adjustedChecks, 'hourly-cap-wording', 'shared-free-window'],
  zerohero: [
    'smart-meter',
    'new-customer',
    'retailer-control',
    'charging-pauses',
    'daily-vs-28-day',
    'stored-solar-rights',
    'evening-incentive',
    'low-import-reward',
    'reward-interactions',
  ],
  four4free: [
    'smart-meter',
    'shared-free-window',
    'stored-solar-rights',
    'daily-vs-yearly',
    'daytime-export-gap',
    'on-time-direct-debit',
    'discount-stacking',
  ],
  solarmax: [
    'smart-meter',
    'no-controlled-load',
    'clock-precedence',
    'contract-midnight',
    'shared-free-window',
    'overnight-access',
    'daily-tiers',
    'stored-solar-rights',
    'benefit-interactions',
    'gst-basis',
  ],
  'agl-rewards': [
    'quote-at-address',
    'solar-battery',
    'digital-meter',
    'no-government-feed-in',
    'inverter-or-export-limit-per-phase',
    'stored-solar-rights',
  ],
  origin: [
    'smart-meter',
    'net-metering',
    'no-premium-feed-in',
    'inverter-or-export-limit',
    'stored-solar-rights',
    'export-limits',
  ],
  dodo: [
    'smart-meter',
    'solar-sharer-opt-in',
    'shared-free-window',
    'small-solar-contract',
    'panel-limit',
    'inverter-limit',
  ],
}

function equipmentChecks(offer: Offer, home: HomeRequest['home']) {
  const checks = ['meter', 'network-tariff', 'fees', 'export-origin', 'retailer-entitlement']
  const exclusions: string[] = []
  if ('requires' in offer) {
    for (const item of offer.requires) {
      if (item === 'solar' && !home.solar) exclusions.push('requires-solar')
      if (item === 'battery' && !home.battery) exclusions.push('requires-battery')
      if (item === 'ev') checks.push('requires-ev')
      if (item === 'existing-customer') checks.push('closed-to-new-customers')
    }
  }
  return { checks, exclusions }
}

/**
 * Equipment can exclude a home. Unconfirmed tariff and enrolment terms
 * stay visible even for an excluded version. Annual holds leave seasonal
 * comparisons available for the general circuit.
 */
export function recurringAccess(offer: Offer, home: HomeRequest['home']) {
  const { checks, exclusions } = equipmentChecks(offer, home)
  const confirmWithoutSolar =
    (offer.family === 'origin' || offer.family === 'agl-rewards') && !home.solar
  checks.push(...productChecks[offer.family])
  if (confirmWithoutSolar) checks.push('access-without-solar')
  if (offer.family === 'origin' && offer.controlledLoad && !offer.circuit)
    checks.push('circuit-terms')
  if ('government' in offer && offer.government.length)
    checks.push('government-eligibility', 'scheme-combination')
  const annualHolds: string[] = []
  if ('controlledLoad' in offer && offer.controlledLoad) {
    checks.push('controlled-load')
    annualHolds.push('controlled-load')
  }
  if (offer.family === 'free4') checks.push('fair-use')
  if (confirmWithoutSolar) annualHolds.push('access-without-solar')
  return { checks, exclusions, annualHolds }
}

// Sale-only reviews. The three EV references must also match the independent
// equipment review above, including existing-customer access for Happy Hour.
const saleReviews = [
  ['FP11199031MRE2@EME', '2026-11-25T01:00:32.837Z', 'SINGLE_RATE', 'happy-hour'],
  ['FP11199034MRE2@EME', '2026-11-25T01:00:32.919Z', 'TIME_OF_USE', 'happy-hour'],
  ['FP11199061MRE2@EME', '2026-11-25T01:00:32.214Z', 'SINGLE_RATE', 'happy-hour-ev'],
  ['FP11199062MRE2@EME', '2026-11-25T01:00:32.476Z', 'TIME_OF_USE', 'happy-hour-ev'],
  ['FP11215332MRE1@EME', '2026-11-03T14:05:18.953Z', 'SINGLE_RATE', 'happy-hour-plus'],
  ['FP11215331MRE1@EME', '2026-11-03T14:05:18.902Z', 'TIME_OF_USE', 'happy-hour-plus'],
  ['FP11199364MRE1@EME', '2026-09-30T14:05:55.819Z', 'TIME_OF_USE', '4free'],
  ['FP11199377MRE1@EME', '2026-09-30T14:05:49.555Z', 'TIME_OF_USE', '4free-ev'],
] as const

/** Flag a sale-only plan ID. The exact revision still needs a separate check. */
export function isFlowSaleId(planId: string) {
  return saleReviews.some(([id]) => planId === id)
}

function salePrices(four: boolean, plus: boolean) {
  if (four) return { start: '2026-10-01', first: '0.20', tail: '0.05' }
  if (plus) return { start: '2026-11-04', first: '0.40', tail: '0.10' }
  return { start: '2026-11-25', first: '0.35', tail: '0.10' }
}

/** Resolve the captured revision before using its access conditions or sale tiers. */
export function flowSaleReview(v: { planId: string; lastUpdated: string }) {
  const match = saleReviews.find(([id, update]) => id === v.planId && update === v.lastUpdated)
  if (!match) return null
  const [, , usage, product] = match
  const four = product === '4free' || product === '4free-ev'
  const plus = product === 'happy-hour-plus'
  const vehicle = product === 'happy-hour-ev' || product === '4free-ev'
  const closed = !four && !plus
  return {
    product,
    usage,
    four,
    plus,
    vehicle,
    closed,
    ...salePrices(four, plus),
    period: four || vehicle ? 'P1D' : 'P1Y',
  }
}
