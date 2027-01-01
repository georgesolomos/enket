import { hourlyWh } from './demand-data.ts'
import { isWinter, type UsageRegion } from './usage.ts'

// Use the source year's calendar for both the sliders and the example totals.
// The bill still applies the local tariff to each actual comparison date.
const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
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

// Each control represents a four-hour mean total. Evening and overnight
// span the full year. Each midday control spans just its half of the year.
function average(region: UsageRegion, start: number, winter?: boolean) {
  let wh = 0
  let count = 0
  for (const [month, weight] of days.entries()) {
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

/** Round regional window means in Wh once to the existing 0.2 kWh controls. */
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

/** Average gross kWh per day for the same two periods as the solar guide. */
export function dailyDemand(region: UsageRegion, use: Use) {
  function half(winter: boolean) {
    let wh = 0
    let count = 0
    for (const [month, weight] of days.entries()) {
      if (isWinter(month) !== winter) continue
      wh += weight * householdWh(region, month, use).reduce((a, b) => a + b, 0)
      count += weight
    }
    return Math.round(wh / count / 100) / 10
  }
  return { summer: half(false), winter: half(true) }
}
