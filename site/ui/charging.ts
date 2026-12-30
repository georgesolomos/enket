import { displayAUD, priceUnits, scale } from '../../src/billing/money.ts'
import type { Band } from '../model.ts'

export type ChargingStep = Pick<Band, 'from' | 'until'> & {
  kWh: string
  action: 'free-refill' | 'paid-refill'
}

/** Show the chosen daily grid refills, with the free window first. A listed rate or physical opening alone is insufficient. */
export function chargingSteps(bands: Band[]) {
  const steps: ChargingStep[] = []
  let previous: Band | undefined
  for (const band of bands) {
    const { track, basis, action, from, until, kWh, priceAUDPerKWh } = band
    if (track !== 'charge' || basis !== 'routine') continue
    if (action !== 'free-refill' && action !== 'paid-refill') continue
    if (!priceAUDPerKWh || !kWh || !(Number(kWh) > 0)) continue
    const last = steps.at(-1)
    if (
      last &&
      last.action === action &&
      last.until === from &&
      previous?.priceAUDPerKWh === priceAUDPerKWh &&
      previous?.tier?.firstKWh === band.tier?.firstKWh
    ) {
      last.until = until
      last.kWh = displayAUD(priceUnits(last.kWh)! + priceUnits(kWh)!, scale, 12)
    } else steps.push({ action, from, until, kWh })
    previous = band
  }
  return steps.sort(
    (a, b) => Number(a.action === 'paid-refill') - Number(b.action === 'paid-refill'),
  )
}
