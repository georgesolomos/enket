import { conditioningPPM, hourlyWh } from './demand-data.ts'
import { isWinter, monthDays, type UsageRegion } from './usage.ts'

const seasons = ['summer', 'autumn', 'winter', 'spring'] as const
function profile(region: UsageRegion, month: number) {
  const season = seasons[Math.floor(((month + 1) % 12) / 3)]!
  return hourlyWh[region][season]
}

type Use = {
  summerMiddayKWh: number
  winterMiddayKWh: number
  eveningKWh: number
  overnightKWh: number
}

// The reviewed example uses four-hour mean totals. Evening and overnight
// span the full year. Each midday control spans just its half of the year.
function average(region: UsageRegion, start: number, winter?: boolean) {
  let wh = 0
  let count = 0
  for (const [month, weight] of monthDays.entries()) {
    if (winter !== undefined && isWinter(month) !== winter) continue
    const hours = profile(region, month)
    wh += weight * hours.slice(start, start + 4).reduce((a, b) => a + b, 0)
    count += weight
  }
  return wh / count
}

function windows(region: UsageRegion) {
  return {
    summerMiddayKWh: average(region, 11, false),
    winterMiddayKWh: average(region, 11, true),
    eveningKWh: average(region, 16),
    overnightKWh: average(region, 0),
  }
}
const means = new Map(
  (Object.keys(hourlyWh) as UsageRegion[]).map((region) => [region, windows(region)]),
)

/** Round regional window means in Wh once to the original 0.2 kWh steps. */
export function regionalUse(region: UsageRegion): Use {
  const mean = means.get(region)!
  const slider = (wh: number) => Math.round(wh / 200) / 5
  return {
    summerMiddayKWh: slider(mean.summerMiddayKWh),
    winterMiddayKWh: slider(mean.winterMiddayKWh),
    eveningKWh: slider(mean.eveningKWh),
    overnightKWh: slider(mean.overnightKWh),
  }
}

/** Gross Wh in each local hour from midnight. Scale only the selected
 * windows to their mean kWh targets, retaining variation between seasons.
 * A zero edit removes just that window. Month zero is January. */
export function householdWh(region: UsageRegion, month: number, use: Use) {
  const mean = means.get(region)!
  const hours: number[] = [...profile(region, month)]
  function adjust(start: number, key: keyof Use) {
    const targetWh = Math.round(use[key] * 1000)
    for (let i = start; i < start + 4; i++)
      hours[i] = Math.round((hours[i]! * targetWh) / mean[key])
  }
  adjust(0, 'overnightKWh')
  adjust(11, isWinter(month) ? 'winterMiddayKWh' : 'summerMiddayKWh')
  adjust(16, 'eveningKWh')
  return hours
}

// Keep individual months distinct. The comparison's reference year
// supplies the weights for both the displayed mean and the edit ratio.
function meanWh(region: UsageRegion | undefined, use: Use, winter: boolean) {
  if (!region) {
    const midday = winter ? use.winterMiddayKWh : use.summerMiddayKWh
    return Math.round((midday + use.eveningKWh + use.overnightKWh) * 1000)
  }
  let wh = 0,
    count = 0
  for (const [month, weight] of monthDays.entries()) {
    if (isWinter(month) !== winter) continue
    wh += weight * householdWh(region, month, use).reduce((a, b) => a + b, 0)
    count += weight
  }
  return wh / count
}

/** Average gross kWh per day for the same two periods as the solar guide. */
export function dailyDemand(region: UsageRegion | undefined, use: Use) {
  const half = (winter: boolean) => Math.round(meanWh(region, use, winter) / 100) / 10
  return { summer: half(false), winter: half(true) }
}

/** Scale all hours in the edited half-year by the same ratio. Matching
 * the displayed default restores the original Wh. Zero removes all use. */
export function demandScale(
  region: UsageRegion | undefined,
  use: Use,
  winter: boolean,
  target: number | undefined,
) {
  if (target === undefined) return 1
  if (target === 0) return 0
  const mean = meanWh(region, use, winter)
  if (!mean) throw new RangeError('Missing household demand profile')
  if (target === Math.round(mean / 100) / 10) return 1
  return (target * 1000) / mean
}

/** Vary only the estimated heating and cooling share of gross household
 * Wh from 4–10 pm local time. Use scaled, whole Wh before solar. Month
 * zero is January. Opposite movements preserve every hour's mean. */
export function eveningDemand(
  hours: number[],
  region: UsageRegion,
  month: number,
  variation: 'mild' | 'busy',
) {
  const season = seasons[Math.floor(((month + 1) % 12) / 3)]!
  const shares = conditioningPPM[region][season]
  const result = [...hours]
  let cumulative = 0
  for (const [index, share] of shares.entries()) {
    const hour = 16 + index
    const load = hours[hour]!
    const before = Math.round(cumulative)
    cumulative += (load * share) / 1_000_000
    const change = Math.round(cumulative) - before
    result[hour] = variation === 'busy' ? load + change : load - change
  }
  return result
}
