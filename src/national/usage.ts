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

// Reference calendar for the household and solar averages shown on
// entry. Bills continue to follow the actual local comparison dates.
export const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const

/** Mean kWh/day and upper slider bound for one six-month solar example.
 * Preserve the 150% limit and stay below 24 kWh/kW/day in every month.
 * Missing data stays unknown. A known zero has no upward adjustment. */
export function solarRange(monthly: readonly number[] | null, solarKW: number, winter: boolean) {
  if (!monthly) return null
  let sum = 0,
    count = 0,
    peak = 0
  for (const [month, days] of monthDays.entries()) {
    if (isWinter(month) !== winter) continue
    const yieldPerKW = monthly[month]!
    sum += Math.round(yieldPerKW * 100) * days
    count += days
    peak = Math.max(peak, yieldPerKW)
  }
  const average = (sum * solarKW) / (100 * count)
  const start = Math.round(average * 10) / 10
  const limit = peak ? Math.min(1.5, 24 / peak) : 0
  return { average, start, max: Math.max(start, Math.floor(average * limit * 10 + 1e-8) / 10) }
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

/** Apply absolute daily solar edits to the original monthly shape. A
 * missing yield remains unknown. Keep four decimals for edited months
 * so even a 100 kW array resolves a tenth of a kWh/day. */
export function solarForHome(
  monthly: readonly number[] | null,
  solarKW: number,
  edits: {
    summerSolarKWh?: number | undefined
    winterSolarKWh?: number | undefined
    summerSolarPercent: number
    winterSolarPercent: number
  },
) {
  const yields = adjustedYield(monthly, edits)
  if (!monthly || !yields || !solarKW) return yields
  for (const winter of [false, true]) {
    const target = winter ? edits.winterSolarKWh : edits.summerSolarKWh
    if (target === undefined) continue
    const range = solarRange(monthly, solarKW, winter)!
    if (target > range.max) throw new RangeError('Solar generation outside the local range')
    if (target === range.start && target !== 0) continue
    const factor = range.average ? target / range.average : 0
    for (const [month, base] of monthly.entries()) {
      if (isWinter(month) === winter) yields[month] = Math.round(base * factor * 10000) / 10000
    }
  }
  return yields
}
