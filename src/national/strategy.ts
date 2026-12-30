import { aud, capacity, energy, kWh, min, output, quantity, rate } from './day.ts'
import type { Settings } from './request.ts'
import type { Strategy } from './terms.ts'

function held(priceBasis: 'held-missing-unit' | 'held-import-limit') {
  return { exact: null, price: { priceBasis, purchasesAUD: null } }
}

/** Compare mutually exclusive uses of a fixed residual load. Reserve three
 * midday hours for the shift and the other three for the home's 2 kWh.
 * Six spare solar kWh are a separate conditional example, never a forecast.
 * Null refill options are unavailable. Each remaining routine carries its
 * own daily AUD basis or hold, even when the unchanged load cannot fit. */
export function evaluateStrategy(s: Settings, rates: Strategy['rates']) {
  const base = 2n * kWh
  const evening = energy(s.eveningKWh)
  const limit = s.importLimitKW === undefined ? null : energy(s.importLimitKW)
  const move = min(evening, limit === null ? 6n * kWh : min(6n * kWh, limit * 3n))
  function cost(change: bigint, avoided: bigint) {
    if (!rates) return held('held-missing-unit')
    if (
      limit !== null &&
      (base > 3n * limit || evening - avoided > 6n * limit || 4n * kWh > 12n * limit)
    )
      return held('held-import-limit')
    const gross =
      rate(rates.dailyAUD) * kWh +
      (base + change) * rate(rates.middayAUDPerKWh) +
      (evening - avoided) * rate(rates.eveningAUDPerKWh) +
      4n * kWh * rate(rates.nightAUDPerKWh)
    const exact = 10n * gross
    const price = {
      priceBasis: 'indicative-including-supply-and-gst' as const,
      purchasesAUD: aud(exact),
    }
    return { exact, price }
  }
  const input = 6n * kWh
  const delivered = output(input)
  const canStore = capacity(s) >= input && s.inverterKW >= 2 && evening >= delivered
  // The fixed midday example has a positive price or no verified unit.
  const grid =
    canStore &&
    s.gridCharging !== 'decline' &&
    s.freeCharging !== 'only' &&
    (limit === null || limit * 3n >= input)
  const spare =
    canStore &&
    s.solarKW >= 2 &&
    (s.solarYieldKWhPerKW === undefined ||
      energy(s.solarYieldKWhPerKW) * energy(s.solarKW) >= input * kWh)
  const unchanged = cost(0n, 0n)
  const shifted = cost(move, move)
  const refill = grid ? cost(input, delivered).price : null
  const solar = spare ? cost(0n, delivered).price : null
  const unchangedPriceBasis = unchanged.price.priceBasis
  const mixed = [shifted.price, refill, solar].some(
    (p) => p && p.priceBasis !== unchangedPriceBasis,
  )
  const day = {
    localHours: {
      midday: ['09:00', '15:00'],
      evening: ['15:00', '21:00'],
      night: ['21:00', '09:00'],
    } as const,
    generalUseKWh: { midday: 2, evening: s.eveningKWh, night: 4 },
    priceBasis: mixed ? 'mixed' : unchangedPriceBasis,
    unchangedPriceBasis,
    unchangedAUD: unchanged.price.purchasesAUD,
    moveAppliances: { kWh: quantity(move), ...shifted.price, selected: false },
    gridRefill: refill
      ? {
          inputKWh: 6,
          deliveredKWh: quantity(delivered),
          extraImportsKWh: quantity(input - delivered),
          ...refill,
          selected: false,
        }
      : null,
    spareSolar: solar
      ? {
          inputKWh: 6,
          deliveredKWh: quantity(delivered),
          ...solar,
          forgoneCreditAUD: null,
          selected: false,
        }
      : null,
  }
  return { day, exact: { unchanged: unchanged.exact, shifted: shifted.exact } }
}

/** Order like-for-like conditional days without promoting them to annual switches.
 * Retain equal costs in stable order, independently for the two routines. */
export function dailyOrder(
  rows: { key: string; exact: ReturnType<typeof evaluateStrategy>['exact'] }[],
) {
  function ordered(action: 'unchanged' | 'shifted') {
    return rows
      .flatMap(({ key, exact }) => {
        const value = exact[action]
        return value === null ? [] : [{ value, key }]
      })
      .sort((a, b) => {
        if (a.value === b.value) return 0
        return a.value < b.value ? -1 : 1
      })
      .map((r) => r.key)
  }
  return { unchanged: ordered('unchanged'), shifted: ordered('shifted') }
}
