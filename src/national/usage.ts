// Two 95% conversions retain (19/20)² of AC input. Keep the ratio
// exact when comparing a later benefit with a forgone purchase or sale.
export const retained = 361n
export const supplied = 400n

// The comparison follows 365 dates, even across 29 February. Use UTC
// midnight arithmetic for date labels, never to infer local hours of use.
// See DECISIONS.md, Approximate yearly costs.
export const comparisonDays = 365
export const dayMs = 86_400_000

// Local minutes from midnight. The night load belongs to the previous
// evening's charge. Paid night-rate refills can start only once it ends.
export const nightEnd = 4 * 60
export const nightRateEnd = 6 * 60
export const eveningStart = 16 * 60
export const eveningEnd = 20 * 60

/** April through September use winter demand and solar adjustments.
 * Month indices start at zero, as in the monthly generation profiles. */
export function isWinter(month: number) {
  return month >= 3 && month <= 8
}

// Only reviewed supplies with the matching solar city and clock can
// select a regional household, even when the home has no panels.
export const regionCity = {
  ACT: 'Canberra',
  NSW: 'Sydney',
  QLD: 'Brisbane',
  SA: 'Adelaide',
  TAS: 'Hobart',
  VIC: 'Melbourne',
} as const
export type UsageRegion = keyof typeof regionCity

/** Three-window fallback for sites without a regional example.
 * Winter midday demand covers the full four hours. */
export const exampleUse = {
  summerMiddayKWh: 4,
  heatingKW: 4.7,
  eveningKWh: 8,
  overnightKWh: 4,
}

/** Apply household percentages to January–December kWh/kW/day. Keep the
 * catalogue's hundredths precision and 24-hour ceiling. A missing profile
 * stays unknown even when a percentage is zero. */
export function adjustedYield(
  monthly: readonly number[] | null,
  {
    summerSolarPercent,
    winterSolarPercent,
  }: { summerSolarPercent: number; winterSolarPercent: number },
) {
  if (!monthly) return null
  return monthly.map((base, month) => {
    const percent = isWinter(month) ? winterSolarPercent : summerSolarPercent
    const hundredths = Math.round(base * 100)
    return Math.min(24, Math.round((hundredths * percent) / 100) / 100)
  })
}
