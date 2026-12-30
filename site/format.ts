import type { Day } from './model.ts'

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
export function energy(value: string | null) {
  if (value === null) return 'Unknown'
  if (Number(value) > 0 && Number(value) < 0.01) return '< 0.01 kWh'
  return Number(value).toLocaleString('en-AU', { maximumFractionDigits: 2 }) + ' kWh'
}

const reasons: Record<string, string> = {
  'scheduled-curve':
    'Break-even unavailable for variable schedules. Compare the yearly costs separately.',
  'adjusted-imports': 'Variable import price unresolved',
  'monthly-allowance-and-retailer-control': 'Confirm monthly allowance and retailer control',
  'controlled-load': 'Separate circuit price missing',
  'circuit-mismatch': 'Circuit does not match',
  'review-inactive': 'Review needs renewal',
  'export-price': 'Confirm export credit and dates',
  'export-agreement': 'export agreement',
  'battery-access': 'battery access',
  'missing-fair-use': 'Shared allowance unknown',
  'unknown-excess': 'Excess price unknown',
  'import-limit': 'Demand exceeds import limit',
  'missing-solar-yield': 'Enter a local solar yield',
  'missing-supply': 'Daily charge missing',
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
  storedSales: 'stored sales',
  'free-refill': 'set a free timer',
  'paid-refill': 'schedule paid charging',
  'stored-sale': 'schedule evening sales',
  'avoid-evening-imports': 'avoid evening imports',
  'retailer-end': 'Credit ends during the year',
  'offer-end': 'Offer ends during the year',
  'review-end': 'Review expires during the year',
  'demand-charge': 'Demand charge unresolved',
  revision: 'Outside verified dates',
  'unreviewed-window': 'Hours need review',
}
export function words(items: string[]) {
  return [...new Set(items)]
    .map((i) => (Object.hasOwn(reasons, i) ? reasons[i] : i.replaceAll('-', ' ')))
    .join(' · ')
}

export function daily(day: Day) {
  return day.netAUD.status === 'held' ? 'Unpriced' : amount(day.netAUD.value)
}
