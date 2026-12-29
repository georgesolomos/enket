import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { kWh, outputFor, quantity, type Settings } from './day.ts'

type Purchases = {
  dailyAUD: string
  middayAUDPerKWh: string
  eveningAUDPerKWh: string
  nightAUDPerKWh: string
}

function cost(rates: Purchases | null, midday: bigint, evening: bigint) {
  if (!rates) return null
  // Validated decimal prices have at most 18 places. Night imports stay fixed.
  const total =
    priceUnits(rates.dailyAUD)! * kWh +
    midday * priceUnits(rates.middayAUDPerKWh)! +
    evening * priceUnits(rates.eveningAUDPerKWh)! +
    4n * kWh * priceUnits(rates.nightAUDPerKWh)!
  return displayAUD(total, scale * kWh, 12)
}

/**
 * Compare a fixed residual load after solar with moving 6 kWh of appliances or
 * charging at 2 kW for three hours. A null price holds all dollars. A null refill
 * preserves direct use when the home lacks room, declines charging or has no battery.
 */
export function strategyDay(settings: Settings, rates: Purchases | null) {
  const input = 6n * kWh
  const delivered = outputFor(input)
  const room = Math.round(settings.usableKWh * 100) - Math.round(settings.reserveKWh * 100)
  // At 95% charge efficiency 6 kWh needs 5.70 kWh above reserve.
  const canStore = room >= 570 && settings.inverterOperatingKW >= 2
  const grid = canStore && settings.gridCharging !== 'decline'
  const base = 2n * kWh
  const evening = 8n * kWh
  return {
    localHours: {
      midday: ['09:00', '15:00'],
      evening: ['15:00', '21:00'],
      night: ['21:00', '09:00'],
    },
    generalUseKWh: { midday: 2, evening: 8, night: 4 },
    priceBasis: rates
      ? ('indicative-including-supply-and-gst' as const)
      : ('held-missing-unit' as const),
    unchangedAUD: cost(rates, base, evening),
    moveAppliances: { kWh: 6, purchasesAUD: cost(rates, base + input, evening - input) },
    gridRefill: grid
      ? {
          inputKWh: 6,
          extraImportsKWh: quantity(input - delivered, 1),
          deliveredKWh: quantity(delivered, 1),
          purchasesAUD: cost(rates, base + input, evening - delivered),
        }
      : null,
    // Six additional kWh otherwise curtailed. Sale proceeds are deliberately unknown.
    spareSolar:
      settings.solarKW >= 2 && canStore
        ? {
            inputKWh: 6,
            deliveredKWh: quantity(delivered, 1),
            purchasesAUD: cost(rates, base, evening - delivered),
            forgoneCreditAUD: null,
          }
        : null,
  }
}
