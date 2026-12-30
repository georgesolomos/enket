/** Starting consumption for the recurring comparison. Winter midday demand
 * includes heating and other household use over the full four hours. */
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
    const percent = month >= 3 && month <= 8 ? winterSolarPercent : summerSolarPercent
    const hundredths = Math.round(base * 100)
    return Math.min(24, Math.round((hundredths * percent) / 100) / 100)
  })
}
