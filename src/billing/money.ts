const precision = 18
export const scale = 10n ** BigInt(precision)

/**
 * Convert a validated decimal price to units of 10⁻¹⁸. Return null beyond 18 fractional
 * digits because rounding a rate could change which plan costs less.
 */
export function priceUnits(price: string) {
  const [whole, fraction = ''] = price.split('.')
  if (fraction.length > precision) return null
  return BigInt(whole + fraction.padEnd(precision, '0'))
}

/**
 * Round an exact AUD fraction with a positive denominator. Ties round away from zero. Show
 * both cent digits but trim trailing zeroes at 12-place precision.
 */
export function displayAUD(amount: bigint, denominator: bigint, digits: 2 | 12) {
  const magnitude = amount < 0n ? -amount : amount
  const rounded = (magnitude * 10n ** BigInt(digits) + denominator / 2n) / denominator
  const s = rounded.toString().padStart(digits + 1, '0')
  const sign = amount < 0n && rounded !== 0n ? '-' : ''
  const value = sign + s.slice(0, -digits) + '.' + s.slice(-digits)
  return digits === 2 ? value : value.replace(/\.?0+$/, '')
}
