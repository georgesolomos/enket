import type { Row } from '../site/model.ts'
import { inclusiveBands, type PriceBand } from '../site/ui/prices.ts'

import { priceBands } from '../site/ui/household.ts'

export function solarRates(row: Row): PriceBand[] {
  const f = row.facts
  if (f.kind !== 'recurring' || !f.schedule) throw Error('Missing solar schedule')
  return inclusiveBands(
    priceBands(f.schedule, true, row.timeline[0]!.date!, 'Australia/Adelaide'),
    f.purchaseGST,
  )
}
// The battery-only examples give us a partial clock. Keep the paid refill
// price visible even when this routine buys nothing in that slot.
export function batteryRates(row: Row): PriceBand[] {
  const period = row.datedExamples ? 'june' : 'winter'
  const bands = row.timeline.find((t) => t.period === period)?.bands ?? []
  const buy: PriceBand[] = bands
    .filter((b) => b.track === 'buy' || b.action === 'paid-refill')
    .map((b) => ({ ...b, track: 'buy' }))
  return row.facts.kind === 'recurring' ? inclusiveBands(buy, row.facts.purchaseGST) : buy
}

// These fictional Adelaide offers list an all-day direct credit and at most
// one evening stored-sale tier. Show listed prices even when sales are off.
export function adelaideRates(row: Row, home: { solar: boolean; battery: boolean }): PriceBand[] {
  const buy = batteryRates(row)
  const facts = row.facts
  if (!home.solar || facts.kind !== 'recurring' || !facts.directAllDay) return buy
  const direct = (from: string, until: string): PriceBand => ({
    track: 'sell',
    from,
    until,
    priceAUDPerKWh: facts.directAUDPerKWh,
  })
  const sale = facts.sale
  if (!home.battery || !sale) return [...buy, direct('00:00', '24:00')]
  return [
    ...buy,
    direct('00:00', sale.from),
    {
      track: 'sell',
      from: sale.from,
      until: sale.until,
      priceAUDPerKWh: sale.first,
      boost: true,
      stored: true,
      tier: { firstKWh: sale.firstKWh, excessAUDPerKWh: sale.tail, shared: false },
    },
    direct(sale.until, '24:00'),
  ]
}
