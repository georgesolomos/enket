import { priceUnits } from '../billing/money.ts'
import type {
  AdjustedVersion,
  Four4freeVersion,
  Offer,
  SolarMaxVersion,
  ZeroheroVersion,
} from './terms.ts'
import { worthStoring, creditFor, inputFor, kWh, min, type household } from './day.ts'

type Sample = Pick<ReturnType<typeof household>, 'offered' | 'direct'>
type SingleWindow = Extract<Offer['retailer'], { pricing: 'single-per-window' }>
type Tiered =
  | AdjustedVersion['retailer']
  | Four4freeVersion['retailer']
  | SolarMaxVersion['retailer']
type Tiers = Omit<NonNullable<Tiered['evening']>, 'from' | 'until'>

// To deliver one stored kWh, forgo 400/361 kWh of direct exports.
// At equality leave the energy for direct sale.
const worthwhile = (price: string, displaced: string) =>
  worthStoring(priceUnits(displaced)!, priceUnits(price)!)

/**
 * Price the first tier before the remaining volume. The stored sale must beat the lost
 * direct credit after losses. A missing price matters only when energy reaches its tier.
 * Use scaled kWh and decimal AUD/kWh. A common positive multiplier on
 * energy and tier sizes preserves exact fractions for export comparisons.
 */
export function eveningSale(
  offered: bigint,
  tiers: Tiers | null,
  displaced = '0',
  multiplier = 1n,
) {
  const none = { sold: 0n, credit: 0n }
  if (offered === 0n) return none
  if (!tiers?.dailyOrder) return { hold: 'evening-tiers' } as const
  const { firstAUDPerKWh: first, tailAUDPerKWh: tail } = tiers
  if (first === null) return { hold: 'first-price' } as const
  if (!worthwhile(first, displaced)) return none

  const block = BigInt(tiers.firstKWh) * kWh * multiplier
  const base = min(block, offered)
  const credit = creditFor(base, first)
  if (offered === base) return { sold: base, credit }

  if (tail === null) return { hold: 'tail-price' } as const
  if (!worthwhile(tail, displaced)) return { sold: base, credit }
  return { sold: offered, credit: credit + creditFor(offered - base, tail) }
}

// ZEROHERO's 10 cents already includes the base credit. With the
// incentive switched off, only the published evening rate applies.
function inclusiveSale(
  offered: bigint,
  r: ZeroheroVersion['retailer'],
  enabled: boolean,
  multiplier: bigint,
) {
  const base = r.base.audPerKWh
  if (!enabled) {
    if (base === null) return { hold: 'evening-price' } as const
    const sold = priceUnits(base) === 0n ? 0n : offered
    return { sold, credit: creditFor(sold, base) }
  }
  if (!r.inclusive) return { hold: 'evening-incentive' } as const
  return eveningSale(
    offered,
    {
      firstKWh: r.inclusive.firstKWh,
      firstAUDPerKWh: r.inclusive.audPerKWh,
      tailAUDPerKWh: base,
      dailyOrder: 'volume-first',
    },
    '0',
    multiplier,
  )
}

function singleSale(offered: bigint, r: SingleWindow, displaced: string) {
  const rate = r.evening?.audPerKWh
  if (rate == null) return { hold: 'evening-price' } as const
  const sold = worthwhile(rate, displaced) ? offered : 0n
  return { sold, credit: creditFor(sold, rate) }
}

function priceStoredSale(
  retailer: Tiered | SingleWindow | ZeroheroVersion['retailer'],
  offered: bigint,
  incentive: boolean,
  multiplier: bigint,
) {
  const displaced = retailer.outsideAUDPerKWh
  if (displaced === null) return { hold: 'daytime-price' } as const
  if ('base' in retailer) return inclusiveSale(offered, retailer, incentive, multiplier)
  if ('pricing' in retailer) return singleSale(offered, retailer, displaced)
  return eveningSale(offered, retailer.evening, displaced, multiplier)
}

/**
 * Deduct the full input needed for a stored sale from direct solar exports.
 * For fractional comparisons supply both energies multiplied by the same
 * positive multiplier. Returned energy and credit retain that scale.
 */
export function solarSale(
  r: Tiered | SingleWindow | ZeroheroVersion['retailer'],
  f: Sample,
  incentive: boolean,
  multiplier = 1n,
) {
  if (f.offered === 0n) return { sold: 0n, credit: 0n, direct: f.direct }
  const sale = priceStoredSale(r, f.offered, incentive, multiplier)
  if ('hold' in sale) return sale
  return { ...sale, direct: f.direct - inputFor(sale.sold) }
}
