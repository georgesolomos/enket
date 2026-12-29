import type { Offer } from './terms.ts'
import type { HomeRequest } from './day.ts'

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
