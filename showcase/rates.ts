import type { Row } from '../site/html.ts'
import type { PriceBand } from '../site/ui/prices.ts'

// These two fictional plans explicitly price the hours outside the model's
// consumption windows. Never extend national sample hours this way.
export function solarRates(row: Row): PriceBand[] {
  const plan = row.facts
  if (plan.kind !== 'recurring' || !plan.imports?.window) throw Error('Expected a solar example')
  const { night, shoulder, midday, window, peak } = plan.imports
  const buy = (from: string, until: string, priceAUDPerKWh: string): PriceBand => ({
    track: 'buy',
    from,
    until,
    priceAUDPerKWh,
  })
  const bands: PriceBand[] = [
    buy('00:00', '06:00', night),
    buy('06:00', window.from, shoulder),
    {
      ...buy(window.from, window.until, midday),
      tier: { firstKWh: window.dailyKWh, shared: true, excessAUDPerKWh: window.excessAUDPerKWh },
    },
    buy(window.until, '16:00', shoulder),
    buy('16:00', '20:00', peak),
    buy('20:00', '24:00', shoulder),
  ]
  const sell = (from: string, until: string): PriceBand => ({
    track: 'sell',
    from,
    until,
    priceAUDPerKWh: plan.directAUDPerKWh,
  })
  const sale = plan.sale
  if (!sale) return [...bands, sell('00:00', '24:00')]
  return [
    ...bands,
    sell('00:00', sale.from),
    {
      track: 'sell',
      from: sale.from,
      until: sale.until,
      priceAUDPerKWh: sale.first,
      boost: true,
      tier: { firstKWh: sale.firstKWh, shared: false, excessAUDPerKWh: sale.tail },
    },
    sell(sale.until, '24:00'),
  ]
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
