import { displayAUD, priceUnits, scale } from '../billing/money.ts'
import { kWh, outputFor, quantity, type Settings } from './day.ts'

// Historical strategy files use the fixed post-solar day described
// in audit/regional/tariffs.md. The appliance shift and battery refill
// each take three hours at 2 kW. Only charging incurs a conversion loss.
const taskKW = 2
const taskKWh = 3 * taskKW
const storageHundredths = taskKWh * 95
const generalUse = { midday: 2, evening: 8, night: 4 }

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
    BigInt(generalUse.night) * kWh * priceUnits(rates.nightAUDPerKWh)!
  return displayAUD(total, scale * kWh, 12)
}

/**
 * Compare a fixed residual load after solar with moving 6 kWh of appliances or
 * charging at 2 kW for three hours. A null price holds all dollars. A null refill
 * preserves direct use when the home lacks room, declines charging or has no battery.
 */
export function strategyDay(settings: Settings, rates: Purchases | null) {
  const input = BigInt(taskKWh) * kWh
  const delivered = outputFor(input)
  const roomHundredths =
    Math.round(settings.usableKWh * 100) - Math.round(settings.reserveKWh * 100)
  // At 95% charge efficiency 6 kWh needs 5.70 kWh above reserve.
  const canStore = roomHundredths >= storageHundredths && settings.inverterOperatingKW >= taskKW
  const grid = canStore && settings.gridCharging !== 'decline'
  const base = BigInt(generalUse.midday) * kWh
  const evening = BigInt(generalUse.evening) * kWh
  return {
    localHours: {
      midday: ['09:00', '15:00'],
      evening: ['15:00', '21:00'],
      night: ['21:00', '09:00'],
    },
    generalUseKWh: { ...generalUse },
    priceBasis: rates
      ? ('indicative-including-supply-and-gst' as const)
      : ('held-missing-unit' as const),
    unchangedAUD: cost(rates, base, evening),
    moveAppliances: { kWh: taskKWh, purchasesAUD: cost(rates, base + input, evening - input) },
    gridRefill: grid
      ? {
          inputKWh: taskKWh,
          extraImportsKWh: quantity(input - delivered, 1),
          deliveredKWh: quantity(delivered, 1),
          purchasesAUD: cost(rates, base + input, evening - delivered),
        }
      : null,
    // Six additional kWh otherwise curtailed. Sale proceeds are deliberately unknown.
    spareSolar:
      settings.solarKW >= taskKW && canStore
        ? {
            inputKWh: taskKWh,
            deliveredKWh: quantity(delivered, 1),
            purchasesAUD: cost(rates, base, evening - delivered),
            forgoneCreditAUD: null,
          }
        : null,
  }
}
