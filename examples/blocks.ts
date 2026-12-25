// One tenth of the regional pilot's hypothetical daily volumes, so that
// both tiers are reachable in an ordinary home. All prices are synthetic.
import { settleDailyBlocks, type BlockTerms, type FlowTrace } from '../src/billing/blocks.ts'
import { day } from './billing.ts'

export const terms: BlockTerms = {
  kind: 'synthetic-daily-blocks',
  clock: 'LOCAL',
  imports: {
    windows: [{ startMinute: 660, endMinute: 840 }],
    dailyWh: 5000,
    firstAUDPerKWh: '0',
    tailAUDPerKWh: '0.3197',
    outsideAUDPerKWh: '0.3197',
  },
  exports: {
    windows: [{ startMinute: 1080, endMinute: 1260 }],
    dailyWh: 3000,
    firstAUDPerKWh: '0.15',
    tailAUDPerKWh: '0.05',
    outsideAUDPerKWh: '0.05',
  },
}

export function flows(order: 'house-and-pv-first' | 'battery-first' | 'delayed'): FlowTrace {
  const intervalMinutes = 30
  const readings = Array.from({ length: 1440 / intervalMinutes }, (_, i) => ({
    start: new Date(Date.parse(day.start) + i * intervalMinutes * 60000).toISOString(),
    gridToLoad: 0,
    gridToBattery: 0,
    solarToGrid: 0,
    batteryToGrid: 0,
  }))
  const early = order === 'battery-first'
  const delayed = order === 'delayed'
  // This fixture starts at Adelaide midnight on a 24-hour day.
  const at = (hour: number, minute = 0) => readings[(hour * 60 + minute) / intervalMinutes]!
  at(early ? 13 : 11).gridToLoad = 2000
  at(12).gridToBattery = 2000
  at(early ? 11 : delayed ? 14 : 13).gridToBattery = 2000
  at(early ? 19 : 18).solarToGrid = 1200
  at(18, 30).batteryToGrid = 1200
  at(early ? 18 : delayed ? 21 : 19).batteryToGrid = 1200
  return { intervalMinutes, readings }
}

if (import.meta.main) {
  const results = (['house-and-pv-first', 'battery-first', 'delayed'] as const).map((order) => ({
    order,
    ...settleDailyBlocks(day, terms, flows(order)),
  }))
  if (process.argv.includes('--json')) console.log(JSON.stringify(results, null, 2))
  else
    console.table(
      results.map((r) => {
        const { imports, exports } = r.days[0]!
        return {
          order: r.order,
          freeChargeWh: imports.first?.batteryWh.min,
          premiumBatteryWh: exports.first?.batteryWh.min,
          importAUD: r.importAUD,
          creditAUD: r.exportCreditAUD,
          netEnergyAUD: r.netEnergyAUD,
        }
      }),
    )
}
