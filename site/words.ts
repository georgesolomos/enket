import { chargingSteps } from './ui/charging.ts'
import { amount, energy, html, type Row, type Day, type Model } from './html.ts'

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
export function name(c: Model, key: string | null) {
  if (!key) return 'Tie'
  const r = c.versions[key]
  if (!r) return 'Unavailable version'
  if (Object.values(c.versions).some((other) => other !== r && other.label === r.label))
    return r.label + ' · ' + r.facts.planId + ' · ' + key.slice(0, 8)
  return r.label
}
export function age(ms: number | null) {
  if (ms === null) return 'Check device clock'
  if (ms < 3600000) return 'Under an hour old'
  return Math.floor(ms / 3600000) + ' h old'
}
export function daily(day: Day) {
  return day.netAUD.status === 'held' ? 'Unpriced' : amount(day.netAUD.value)
}
export function lead(r: Row, c: Model) {
  if (r.status === 'review-inactive') return 'Wait for a new review before relying on these hours.'
  if (r.exclusions.length) return 'Check equipment requirements before comparing this plan.'
  if (r.ownerConflicts.length) return 'This plan requires an action you declined.'
  if (r.day)
    return `Move ${energy(r.day.moveAppliances.kWh)} of appliance use from evening to 09:00–15:00. Check the example day.`
  if (r.shift)
    return words([r.shift.comparison?.signal ?? 'no-movable-load']) + '. Compare these hours only.'
  if (r.currentTimer) {
    const t = r.currentTimer
    if (t.status === 'held') return words([t.reason]) + '. Check dated hours below.'
    if (t.status === 'physical-only') return 'Check the disputed price before setting a timer.'
    return `Try ${t.charging.from}–${t.charging.until} for household use. Check the shared limit first.`
  }
  if (r.facts.kind === 'recurring' && r.timeline.some((x) => x.date)) return scheduledAdvice(r)
  return repeating(r, c)
}
function scheduledAdvice(r: Row) {
  for (const example of r.timeline) {
    const sale = example.bands.find((b) => b.action === 'stored-sale' && Number(b.kWh) > 0)
    if (sale)
      return (
        'On ' +
        example.date +
        ' check permission to sell ' +
        energy(sale.kWh) +
        ' of stored solar at ' +
        sale.from +
        '–' +
        sale.until +
        '.'
      )
    const steps = chargingSteps(example.bands)
    if (steps.length)
      return (
        'On ' +
        example.date +
        ' charge ' +
        steps
          .map((step) => energy(step.kWh) + ' at ' + step.from + '–' + step.until)
          .join(' and ') +
        '. Check the dated rates and any shared allowance.'
      )
  }
  return 'Compare the dated Buy and Sell periods and daily supply charge.'
}
function repeating(r: Row, c: Model) {
  const sale = r.timeline
    .find((t) => t.period === 'summer')
    ?.bands.find((b) => b.action === 'stored-sale')
  const w = r.winter
  if (!w) return 'Check terms first.'
  if (sale && r.summer?.effort.includes('stored-sale'))
    return `Keep enough for tonight. Check permission to sell ${energy(r.summer.storedSolarKWh)} of spare solar at ${sale.from}–${sale.until} on a summer day.`
  const paid = paidAdvice(r, w)
  const window = r.facts.kind === 'recurring' && r.facts.imports?.window
  if (window && w.freeHouseKWh !== null) {
    const time = window.from + '–' + window.until
    if (w.effort.includes('free-refill'))
      return (
        `Try charging at ${time}. A winter day leaves ${energy(w.freeChargeKWh)} free after household use, if allowed.` +
        paid +
        (c.assumptions.solar && r.summer?.directSolarKWh
          ? ' Check the credit for ' +
            energy(r.summer.directSolarKWh) +
            ' of direct summer exports per day.'
          : '')
      )
    if (!c.assumptions.solar)
      return (
        `Use power at ${time}. The shared allowance covers ${energy(w.freeHouseKWh)} of winter household use.` +
        paid
      )
  }
  if (paid) return paid.trim()
  if (c.assumptions.solar && r.summer?.directSolarKWh && r.summer.directSolarKWh !== '0')
    return `Check the daytime credit for ${energy(r.summer.directSolarKWh)} of direct solar exports on a summer day.`
  return 'Compare the daily charge and evening purchases. Check prices before switching.'
}
export function conditions(r: Row) {
  const f = r.facts
  const risks = [...r.blocks, ...(r.annualAUD.status === 'held' ? r.annualAUD.reasons : [])]
  return html`${risks.length > 0 && html`<p class="warning">${words(risks)}</p>`}
  ${r.ownerQuestions.length > 0 && html`<p>Would you accept ${words(r.ownerQuestions)}?</p>`}
  ${r.ownerConflicts.length > 0 && html`<p>Declined · ${words(r.ownerConflicts)}</p>`}
  ${(f.vpp !== 'not-indicated' || f.retailerControl !== 'not-indicated') &&
  html`<p>VPP · ${words([f.vpp])} / Retailer control · ${words([f.retailerControl])}</p>`}`
}

function paidAdvice(r: Row, w: Day) {
  const refill = r.timeline
    .find((t) => t.period === 'winter')
    ?.bands.find((b) => b.action === 'paid-refill')
  return refill && w.effort.includes('paid-refill')
    ? ' Check a paid ' +
        refill.from +
        '–' +
        refill.until +
        ' refill of ' +
        energy(w.paidChargeKWh) +
        ' to reduce evening purchases.'
    : ''
}
