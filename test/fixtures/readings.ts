import { day } from '../../examples/billing.ts'

export function emptyTrace(start = day.start, count = 48, step = 30) {
  const readings = Array.from({ length: count }, (_, i) => ({
    start: new Date(Date.parse(start) + i * step * 60000).toISOString(),
    gridToLoad: 0,
    gridToBattery: 0,
    solarToGrid: 0,
    batteryToGrid: 0,
  }))
  return { intervalMinutes: step, readings }
}
