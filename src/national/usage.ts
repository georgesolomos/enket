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

// 2021 Residential Baseline Study projections for 2027, rounded to the slider step.
// Gross kWh per dwelling from 11:00 to 15:00, before solar or storage.
// See audit/market/household-use.md for periods, weighting, and limitations.
// Only reviewed sites opt in. The city checks the current catalogue mapping.
export const regionalMidday = {
  ACT: { city: 'Canberra', summerKWh: 2.4, winterKWh: 2.8 },
  NSW: { city: 'Sydney', summerKWh: 2.8, winterKWh: 2.8 },
  QLD: { city: 'Brisbane', summerKWh: 3.6, winterKWh: 3.2 },
  SA: { city: 'Adelaide', summerKWh: 2.6, winterKWh: 2.2 },
  TAS: { city: 'Hobart', summerKWh: 3, winterKWh: 3.6 },
  VIC: { city: 'Melbourne', summerKWh: 2.4, winterKWh: 2 },
} as const
export type UsageRegion = keyof typeof regionalMidday

/** Common evening and overnight use, plus the fallback for sites without
 * a regional example. Winter midday demand covers the full four hours. */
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
