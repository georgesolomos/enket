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

const rate = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 2 })
const narrowRate = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 })

/** Keep nonzero prices distinct from zero even on narrow strips. */
export function cents(price: string | null, compact = false) {
  if (price === null) return '?'
  // Shift the validated AUD decimal as text so a half-cent boundary survives conversion.
  const value = (price + 'e2') as Intl.StringNumericLiteral
  if (Number(value) > 0 && Number(value) < (compact ? 1 : 0.01)) return compact ? '<1¢' : '<0.01¢'
  return (compact ? narrowRate : rate).format(value) + '¢'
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
  let tail =
    tier.excessAUDPerKWh === null
      ? 'excess price unknown'
      : 'then ' + cents(tier.excessAUDPerKWh) + '/kWh'
  if (tier.second)
    tail +=
      ' for the next ' + tier.second.nextKWh + ' kWh, then ' + cents(tier.second.tail) + '/kWh'
  return (
    rate + ' for the first ' + tier.firstKWh + ' kWh' + (tier.shared ? shared : '') + ', ' + tail
  )
}
