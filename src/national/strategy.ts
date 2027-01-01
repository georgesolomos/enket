import { aud, capacity, energy, kWh, min, output, quantity, rate } from './day.ts'
import type { Settings } from './request.ts'
import type { Strategy } from './terms.ts'

// Fixed residual-load example only (README.md, fixed midday example).
// Split 09:00–15:00 equally. Ordinary use and a shift or refill never
// compete for the same import capacity. Keep night use fixed at 21:00–09:00.
const middayKWh = 2
const nightKWh = 4
const middayUse = energy(middayKWh)
const nightUse = energy(nightKWh)
const hoursPerMiddayTask = 3n
const eveningHours = 6n
const nightHours = 12n

// Compare the same 2 kW × 3 hours of appliances or charging. Appliances
// can move in part. Both charging options require the full input.
const refillKW = 2
const refillKWh = refillKW * Number(hoursPerMiddayTask)
const refillInput = energy(refillKWh)
const delivered = output(refillInput)

function held(priceBasis: 'held-missing-unit' | 'held-import-limit') {
  return { exact: null, price: { priceBasis, purchasesAUD: null } }
}

// Equal use in each of the 12 hours keeps the same night load on every
// offer. The community fee applies even when the allowance goes unused.
function nightCost(rates: NonNullable<Strategy['rates']>) {
  const option = rates.nightOption
  const ordinary = rate(rates.nightAUDPerKWh)
  if (!option) return nightUse * ordinary
  if (option.kind === 'included') {
    const free = min(nightUse, energy(option.firstKWh))
    return (nightUse - free) * ordinary + rate(option.dailyFeeAUD) * kWh
  }
  const cheaper = (nightUse * 7n) / nightHours
  return cheaper * rate(option.price) + (nightUse - cheaper) * ordinary
}

function dailyCosts(home: Settings, rates: Strategy['rates']) {
  const evening = energy(home.eveningKWh)
  const { importLimitKW } = home
  const limit = importLimitKW === undefined ? null : energy(importLimitKW)
  const middayRoom = limit === null ? refillInput : limit * hoursPerMiddayTask
  const moved = min(evening, min(refillInput, middayRoom))

  function cost(extraMidday: bigint, avoidedEvening: bigint) {
    if (!rates) return held('held-missing-unit')

    // A shift can rescue an evening that would exceed the connection limit.
    const remaining = evening - avoidedEvening
    if (limit !== null) {
      const fits =
        middayUse <= middayRoom &&
        remaining <= limit * eveningHours &&
        nightUse <= limit * nightHours
      if (!fits) return held('held-import-limit')
    }

    const gross =
      rate(rates.dailyAUD) * kWh +
      (middayUse + extraMidday) * rate(rates.middayAUDPerKWh) +
      remaining * rate(rates.eveningAUDPerKWh) +
      nightCost(rates)
    // These prices already include GST. Match the denominator in aud().
    const exact = 10n * gross
    const price = {
      priceBasis: 'indicative-including-supply-and-gst' as const,
      purchasesAUD: aud(exact),
    }
    return { exact, price }
  }

  // The example uses the entire discharge that evening. A smaller
  // shortfall cannot justify a partial version of the fixed refill.
  const hasRoom = capacity(home) >= refillInput
  const fitsBattery = hasRoom && home.inverterKW >= refillKW
  const canRefill = fitsBattery && evening >= delivered

  // The fixed midday price is positive or unverified, never proven free.
  const { gridCharging, freeCharging } = home
  const gridAllowed = gridCharging !== 'decline' && freeCharging !== 'only'
  const grid = canRefill && gridAllowed && middayRoom >= refillInput
  const solar = canRefill && canSupplySpareSolar(home)

  return {
    moved,
    unchanged: cost(0n, 0n),
    shifted: cost(moved, moved),
    refill: grid ? cost(refillInput, delivered).price : null,
    spare: solar ? cost(0n, delivered).price : null,
  }
}

function canSupplySpareSolar({ solarKW, solarYieldKWhPerKW }: Settings) {
  if (solarKW < refillKW) return false
  // Spare production is hypothetical unless a stated yield rules it out.
  if (solarYieldKWhPerKW === undefined) return true
  return energy(solarYieldKWhPerKW) * energy(solarKW) >= refillInput * kWh
}

/** Compare mutually exclusive routines on one conditional day. Null
 * options are unavailable. Each feasible routine keeps its own daily
 * AUD basis or hold, even when the unchanged load cannot fit. */
export function evaluateStrategy(home: Settings, rates: Strategy['rates']) {
  const { moved, unchanged, shifted, refill, spare } = dailyCosts(home, rates)
  const unchangedPriceBasis = unchanged.price.priceBasis
  const mixed = [shifted.price, refill, spare].some(
    (option) => option && option.priceBasis !== unchangedPriceBasis,
  )

  const day = {
    localHours: {
      midday: ['09:00', '15:00'],
      evening: ['15:00', '21:00'],
      night: ['21:00', '09:00'],
    } as const,
    generalUseKWh: { midday: middayKWh, evening: home.eveningKWh, night: nightKWh },
    priceBasis: mixed ? 'mixed' : unchangedPriceBasis,
    unchangedPriceBasis,
    unchangedAUD: unchanged.price.purchasesAUD,
    moveAppliances: { kWh: quantity(moved), ...shifted.price, selected: false },
    gridRefill: refill
      ? {
          inputKWh: refillKWh,
          deliveredKWh: quantity(delivered),
          extraImportsKWh: quantity(refillInput - delivered),
          ...refill,
          selected: false,
        }
      : null,
    spareSolar: spare
      ? {
          inputKWh: refillKWh,
          deliveredKWh: quantity(delivered),
          ...spare,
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
