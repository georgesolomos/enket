export const area = { postcode: '5000', distributor: 'SA Power Networks' } as const

const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
export function band(unitPrice: string, ...windows: string[]) {
  return {
    period: 'P1D',
    rates: [{ unitPrice, measureUnit: 'KWH' }],
    timeOfUse: windows.map((w) => ({
      days: [...days],
      startTime: w.slice(0, 5),
      endTime: w.slice(6),
    })),
  }
}
