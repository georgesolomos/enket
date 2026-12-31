import type { Band } from '../model.ts'

export type PriceBand = Pick<Band, 'from' | 'until' | 'priceAUDPerKWh' | 'tier'> & {
  track: 'buy' | 'sell'
  boost?: boolean
  stored?: boolean
  exampleDate?: string
  uncapped?: boolean
  houseOnly?: boolean
}

/** Prototype guide colours compare listed cents per kWh, before rounding. */
export function priceStyle(band: PriceBand) {
  const price = band.priceAUDPerKWh
  if (price === null) return 'missing'
  if (band.track === 'sell') return band.boost ? 'boost' : 'ordinary'
  if (Number(price) === 0) return 'free'
  if (Number(price) < 0.25) return 'low'
  if (Number(price) >= 0.5) return 'peak'
  return 'ordinary'
}

/** Keep nonzero prices distinct from zero even on narrow strips. */
export function cents(price: string | null, compact = false) {
  if (price === null) return '?'
  const value = Number(price) * 100
  if (compact && value > 0 && value < 1) return '<1¢'
  return value.toLocaleString('en-AU', { maximumFractionDigits: compact ? 0 : 6 }) + '¢'
}

export function describePrice(band: PriceBand) {
  const example = band.exampleDate ? 'Varies · ' + band.exampleDate + ' · ' : ''
  const hours = example + band.from + '–' + band.until
  const price = band.priceAUDPerKWh
  if (price === null) return hours + ' · Price unconfirmed'
  const rate = hours + ' · ' + cents(price) + '/kWh' + (band.houseOnly ? ' · household only' : '')
  if (band.uncapped) return rate + ' · No cap'
  const tier = band.tier
  if (!tier) return rate
  if (tier.firstKWh === null) return rate + ' · Allowance unknown'
  const shared = band.exampleDate ? ' shared' : ' shared daily'
  const tail =
    tier.excessAUDPerKWh === null
      ? 'excess price unknown'
      : 'then ' + cents(tier.excessAUDPerKWh) + '/kWh'
  return (
    rate + ' for the first ' + tier.firstKWh + ' kWh' + (tier.shared ? shared : '') + ', ' + tail
  )
}
