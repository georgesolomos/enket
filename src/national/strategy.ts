import { aud, capacity, energy, kWh, min, output, quantity, rate } from './day.ts'
import type { Settings } from './request.ts'
import type { Strategy } from './terms.ts'

/** Compare mutually exclusive uses of a fixed residual load. Reserve three
 * midday hours for the shift and the other three for the home's 2 kWh.
 * Six spare solar kWh are a separate conditional example, never a forecast. */
export function evaluateStrategy(s: Settings, rates: Strategy['rates']) {
  const base = 2n * kWh
  const evening = energy(s.eveningKWh)
  const limit = energy(s.importLimitKW)
  const move = min(evening, min(6n * kWh, limit * 3n))
  function cost(change: bigint, avoided: bigint) {
    if (!rates || base > 3n * limit || evening - avoided > 6n * limit || 4n * kWh > 12n * limit)
      return null
    const gross =
      rate(rates.dailyAUD) * kWh +
      (base + change) * rate(rates.middayAUDPerKWh) +
      (evening - avoided) * rate(rates.eveningAUDPerKWh) +
      4n * kWh * rate(rates.nightAUDPerKWh)
    return 10n * gross
  }
  const input = 6n * kWh
  const delivered = output(input)
  const canStore = capacity(s) >= input && s.inverterKW >= 2 && evening >= delivered
  const grid = canStore && s.gridCharging !== 'decline' && limit * 3n >= input
  const spare =
    canStore &&
    s.solarKW >= 2 &&
    (s.solarYieldKWhPerKW === undefined ||
      energy(s.solarYieldKWhPerKW) * energy(s.solarKW) >= input * kWh)
  const exact = { unchanged: cost(0n, 0n), shifted: cost(move, move) }
  const show = (v: bigint | null) => (v === null ? null : aud(v))
  const unchangedAUD = show(exact.unchanged)
  let priceBasis = 'indicative-including-supply-and-gst'
  if (!rates) priceBasis = 'held-missing-unit'
  else if (unchangedAUD === null) priceBasis = 'held-import-limit'
  const day = {
    localHours: {
      midday: ['09:00', '15:00'],
      evening: ['15:00', '21:00'],
      night: ['21:00', '09:00'],
    },
    generalUseKWh: { midday: 2, evening: s.eveningKWh, night: 4 },
    priceBasis,
    unchangedAUD,
    moveAppliances: { kWh: quantity(move), purchasesAUD: show(exact.shifted), selected: false },
    gridRefill: grid
      ? {
          inputKWh: 6,
          deliveredKWh: quantity(delivered),
          extraImportsKWh: quantity(input - delivered),
          purchasesAUD: show(cost(input, delivered)),
          selected: false,
        }
      : null,
    spareSolar: spare
      ? {
          inputKWh: 6,
          deliveredKWh: quantity(delivered),
          purchasesAUD: show(cost(0n, delivered)),
          forgoneCreditAUD: null,
          selected: false,
        }
      : null,
  }
  return { day, exact }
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
