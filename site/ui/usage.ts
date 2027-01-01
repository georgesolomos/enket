import { dailyDemand } from '../../src/national/demand.ts'
import { adjustedYield, exampleUse, type UsageRegion } from '../../src/national/usage.ts'
import type { HomeRequest, Query } from '../../src/national/request.ts'

export type HouseholdTariff = {
  rates: Query['usage']
  circuit: 'yes' | 'no'
}
export const defaultTariff: HouseholdTariff = { rates: 'any', circuit: 'no' }

export type Usage = {
  summerMiddayKWh: number
  winterMiddayKWh: number
  eveningKWh: number
  overnightKWh: number
  summerSolarPercent: number
  winterSolarPercent: number
}
export type SolarProfile = { solarKW: number; monthly: readonly number[] | null }

export const defaultUsage: Usage = {
  summerMiddayKWh: exampleUse.summerMiddayKWh,
  winterMiddayKWh: exampleUse.heatingKW * 4,
  eveningKWh: exampleUse.eveningKWh,
  overnightKWh: exampleUse.overnightKWh,
  summerSolarPercent: 100,
  winterSolarPercent: 100,
}

// The first worker reply has resolved the reviewed site, even without panels.
// Use the same example for initial display and Reset usage, never the edited reply.
export function startingUsage(home: {
  summerMiddayKWh: number
  heatingKW: number
  eveningKWh: number
  overnightKWh: number
}): Usage {
  return {
    ...defaultUsage,
    summerMiddayKWh: home.summerMiddayKWh,
    winterMiddayKWh: home.heatingKW * 4,
    eveningKWh: home.eveningKWh,
    overnightKWh: home.overnightKWh,
  }
}

/** The winter input is a four-hour total in 0.2 kWh steps, exactly
 * representable by the worker's average kW in hundredths. */
export function withUsage(home: HomeRequest['home'], usage: Usage) {
  const { winterMiddayKWh, summerSolarPercent, winterSolarPercent, ...periods } = usage
  return {
    ...home,
    ...periods,
    heatingKW: Math.round(winterMiddayKWh * 25) / 100,
    ...(home.solar && { summerSolarPercent, winterSolarPercent }),
  }
}

/** Household demand in kWh per example day, before solar and battery flows. */
export function dailyUse(usage: Usage, region?: UsageRegion) {
  if (region) return dailyDemand(region, usage)
  const total = (midday: number) =>
    Math.round((midday + usage.eveningKWh + usage.overnightKWh) * 100) / 100
  return { summer: total(usage.summerMiddayKWh), winter: total(usage.winterMiddayKWh) }
}

/** Illustrative production before clipping, weighted by calendar days in a
 * standard year. Returns null when the site's solar profile is missing. */
export function dailySolar(profile: SolarProfile, usage: Usage) {
  const monthly = adjustedYield(profile.monthly, usage)
  if (!monthly) return null
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const average = (months: number[]) => {
    let output = 0,
      count = 0
    for (const month of months) {
      output += Math.round(monthly[month]! * 100) * days[month]!
      count += days[month]!
    }
    return Math.round((output * profile.solarKW) / (10 * count)) / 10
  }
  return { summer: average([9, 10, 11, 0, 1, 2]), winter: average([3, 4, 5, 6, 7, 8]) }
}
