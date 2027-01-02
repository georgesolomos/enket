import type { Day, Row } from './model.ts'

export function amount(value: string | null, unit = '') {
  if (value === null) return 'Unknown'
  const v = Number(value)
  if (v !== 0 && Math.abs(v) < 0.01) return (v < 0 ? '−' : '') + '< $0.01' + unit
  return (
    (v < 0 ? '−' : '') +
    '$' +
    Math.abs(v).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
    unit
  )
}
export function energy(value: string | number | null) {
  if (value === null) return 'Unknown'
  if (Number(value) > 0 && Number(value) < 0.01) return '< 0.01 kWh'
  return Number(value).toLocaleString('en-AU', { maximumFractionDigits: 2 }) + ' kWh'
}

const reasons: Record<string, string> = {
  solar: 'solar',
  battery: 'a battery',
  'no-solar': 'a home without solar',
  'grid-charging': 'grid charging',
  'stored-sales': 'stored energy sales',
  withdrawn: 'Plan withdrawn',
  replaced: 'Plan version replaced',
  'no-reviewed-plans': 'No reviewed plans for this supply',
  'energy-component-only': 'Energy component only',
  'missing-unit': 'Price unit missing',
  'no-movable-load': 'No electricity use can move within the import limit',
  'missing-clock': 'Supply time zone unknown',
  'unsupported-hours': 'Hours outside the supported example',
  'closed-to-new-customers': 'Closed to new customers',
  'enrolment-disputed': 'Enrolment disputed',
  closed: 'Closed to new customers',
  disputed: 'Enrolment disputed',
  'network-tariff': 'network tariff',
  '50 kW inverter or export limit': 'inverter capacity up to 50 kW or exports limited to 50 kW',
  'confirm-meter': 'confirm meter type',
  'confirm-eligibility': 'confirm eligibility',
  'ami-available-and-installed': 'smart meter available and installed',
  'class-3a': 'class 3A eligibility',
  'solar-sharer-opt-in': 'Solar Sharer opt-in',
  'conflicting-free-claim': 'conflicting free offer',
  subscription: 'Subscription terms unresolved',
  'scheduled-curve':
    'Break-even unavailable for variable schedules. Compare the yearly costs separately.',
  'adjusted-imports': 'Variable import price unresolved',
  'monthly-allowance-and-retailer-control': 'Confirm monthly allowance and retailer control',
  'controlled-load': 'Separate circuit price missing',
  'circuit-mismatch': 'Circuit does not match',
  'review-inactive': 'Review newer than comparison',
  'export-price': 'Confirm export credit and dates',
  'export-agreement': 'export agreement',
  'battery-access': 'battery access',
  'missing-fair-use': 'Shared allowance unknown',
  'unknown-excess': 'Excess price unknown',
  'import-limit': 'Demand exceeds import limit',
  'missing-solar-yield': 'Enter a local solar yield',
  'missing-supply': 'Main daily supply charge missing',
  'missing-circuit-supply': 'Separate circuit daily charge missing',
  'meter charge depends on installation': 'Check the meter fee for your installation',
  'import-terms': 'Check purchase rates',
  equipment: 'Equipment does not fit',
  'example-only': 'Example only',
  'strategy-example': 'One example day only',
  'dated-example': 'Dated hours only',
  'missing-listing-unit': 'Listing unit missing',
  'conflicting-price': 'Price disputed',
  'missing-import-unit': 'Purchase unit missing',
  'network-mismatch': 'Different supply',
  'missing-revision': 'Exact revision unavailable here',
  'outside-effective-dates': 'Outside offer dates',
  'insufficient-surplus': 'No spare stored solar within these limits',
  'stored-sale-off': 'Scheduled sales are off',
  incomparable: 'Choose two comparable yearly estimates',
  vpp: 'VPP membership',
  retailerControl: 'retailer control',
  gridCharging: 'grid charging',
  storedSales: 'stored energy sales',
  'free-refill': 'set a free timer',
  'paid-refill': 'schedule paid charging',
  'stored-sale': 'schedule evening sales',
  'avoid-evening-imports': 'avoid evening imports',
  'retailer-end': 'Export credit does not cover the comparison year',
  'offer-end': 'Offer ends during the year',
  'demand-charge': 'Demand charge unresolved',
  revision: 'Outside verified dates',
  'unreviewed-window': 'Hours need review',
}
function wording(code: string) {
  if (Object.hasOwn(reasons, code)) return reasons[code]!
  // Retailer checks can be sentences, including hyphenated words.
  return /^[a-z]+(-[a-z]+)+$/.test(code) ? code.replaceAll('-', ' ') : code
}

export function words(items: string[]) {
  return [...new Set(items.map(wording))].join(' · ')
}

export function list(items: string[]) {
  if (items.length < 3) return items.join(' and ')
  return items.slice(0, -1).join(', ') + ', and ' + items.at(-1)
}

export function conditions(items: string[]) {
  return list([...new Set(items.map(wording))])
}

export function daily(day: Day) {
  return day.netAUD.status === 'held' ? 'Unpriced' : amount(day.netAUD.value)
}

type Example = NonNullable<Row['day']>

/** Each daily routine has its own price basis, even when the other routine cannot fit. */
export function routinePrice(
  basis: Example['unchangedPriceBasis'],
  price: string | null,
  limit: number | undefined,
) {
  if (basis === 'held-import-limit')
    return limit === undefined
      ? 'Exceeds the import limit'
      : 'Exceeds the ' + limit + ' kW import limit'
  if (basis === 'held-missing-unit') return 'Price unit missing'
  return amount(price)
}

export function shiftDirection(signal: string) {
  if (signal === 'lower-at-noon') return 'If both rates are per kWh, the midday rate is lower.'
  if (signal === 'higher-at-noon') return 'If both rates are per kWh, the evening rate is lower.'
  if (signal === 'same-price') return 'If both rates are per kWh, the rates are equal.'
  return 'Check both rates with the retailer.'
}
