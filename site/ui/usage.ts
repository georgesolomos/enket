import { dailyDemand } from '../../src/national/demand.ts'
import { exampleUse, type UsageRegion } from '../../src/national/usage.ts'
import type { HomeRequest, Query } from '../../src/national/request.ts'

export type HouseholdTariff = {
  rates: Query['usage']
  circuit: 'yes' | 'no' | 'unsure'
}
export const defaultTariff: HouseholdTariff = { rates: 'any', circuit: 'no' }

export type Usage = {
  summerDailyKWh: number
  winterDailyKWh: number
  summerSolarKWh?: number | undefined
  winterSolarKWh?: number | undefined
}
export type SolarProfile = { solarKW: number; monthly: readonly number[] | null }

// The initial worker reply identifies the local shape before any edits.
// Keep solar blank until changed, so the original monthly yields survive.
export function startingUsage(home: {
  usageRegion?: UsageRegion | undefined
  summerMiddayKWh: number
  heatingKW: number
  eveningKWh: number
  overnightKWh: number
}): Usage {
  const { summer, winter } = dailyDemand(home.usageRegion, {
    ...home,
    winterMiddayKWh: home.heatingKW * 4,
  })
  return { summerDailyKWh: summer, winterDailyKWh: winter }
}
export const defaultUsage = startingUsage(exampleUse)

export function usageChanged(value: Usage, example: Usage, solar: boolean) {
  return (
    value.summerDailyKWh !== example.summerDailyKWh ||
    value.winterDailyKWh !== example.winterDailyKWh ||
    (solar && (value.summerSolarKWh !== undefined || value.winterSolarKWh !== undefined))
  )
}

/** Keep absolute solar values with the panel size they describe. */
export function consumptionOnly({ summerDailyKWh, winterDailyKWh }: Usage): Usage {
  return { summerDailyKWh, winterDailyKWh }
}

export function withUsage(home: HomeRequest['home'], usage: Usage) {
  return { ...home, ...(home.solar ? usage : consumptionOnly(usage)) }
}
