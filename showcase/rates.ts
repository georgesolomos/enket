import type { Row } from '../site/model.ts'
import type { PriceBand } from '../site/ui/prices.ts'

import { priceBands } from '../site/ui/household.ts'

export function solarRates(row: Row): PriceBand[] {
  const f = row.facts
  if (f.kind !== 'recurring' || !f.schedule) throw Error('Missing solar schedule')
  return priceBands(f.schedule, true, row.timeline[0]!.date!, 'Australia/Adelaide')
}
// The battery-only examples give us a partial clock. Keep the paid refill
// price visible even when this routine buys nothing in that slot.
export function batteryRates(row: Row): PriceBand[] {
  const period = row.datedExamples ? 'june' : 'winter'
  const bands = row.timeline.find((t) => t.period === period)?.bands ?? []
  return bands
    .filter((b) => b.track === 'buy' || b.action === 'paid-refill')
    .map((b) => ({ ...b, track: 'buy' }))
}
