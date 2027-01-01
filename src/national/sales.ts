import { retained, supplied } from './usage.ts'
import { input, kWh, min, output, positive, rate, type Day } from './day.ts'
import type { Settings } from './request.ts'
import type { Recurring } from './terms.ts'

/** Offer only spare stored solar. A veto leaves direct exports available. */
export function offered(d: Day, s: Settings) {
  if (s.storedSales === 'decline' || s.strategy === 'set-and-forget') return 0n
  if (s.saleSharePercent !== undefined) return (d.available * BigInt(s.saleSharePercent)) / 100n
  return s.strategy === 'maximise-earnings' ? d.available : d.available / 2n
}

/** Whether the reviewed export prices cover this local example date. */
export function creditApplies(r: Pick<Recurring, 'creditDates'>, date: string) {
  const dates = r.creditDates
  return dates === 'revision' || (dates !== null && dates.from <= date && date <= dates.through)
}

/** Price declining tiers in order. An otherwise curtailed input has no
 * displaced credit. Beyond it a sale must beat the full lost AC input. */
export function sales(
  r: Pick<Recurring, 'creditDates' | 'directAUDPerKWh' | 'sale'>,
  d: Day,
  offer: bigint,
  date: string,
  multiple = 1n,
) {
  const current = creditApplies(r, date)
  const directRate = current && r.directAUDPerKWh !== null ? rate(r.directAUDPerKWh) : null
  const curtailed = d.curtailed * multiple
  const unpriced = d.direct > 0n && directRate === null
  let sold = 0n
  let timedCredit = 0n
  function tier(end: bigint, price: bigint) {
    if (!price) return
    let limit = min(end, offer)
    if (directRate === null || price * retained <= directRate * supplied)
      limit = min(limit, output(curtailed))
    const add = positive(limit - sold)
    timedCredit += add * price
    sold += add
  }
  if (r.sale && current && !unpriced) {
    tier(BigInt(r.sale.firstKWh) * kWh * multiple, rate(r.sale.first))
    tier(offer, rate(r.sale.tail))
  }
  const storedInput = input(sold)
  const displaced = positive(storedInput - curtailed)
  const direct = d.direct * multiple - displaced
  const saleOutsideDates = !current && r.sale && offer > 0n
  const credit =
    unpriced || saleOutsideDates ? null : 10n * (direct * (directRate ?? 0n) + timedCredit)
  return {
    sold,
    storedInput,
    displaced,
    direct,
    credit,
    curtailed: positive(curtailed - storedInput),
  }
}
