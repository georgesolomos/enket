import type { Band } from '../html.ts'

export type ChargingStep = Pick<Band, 'from' | 'until'> & {
  kWh: string
  action: 'free-refill' | 'paid-refill'
}

/** Show the chosen daily grid refills, with the free window first. A listed rate or physical opening alone is insufficient. */
export function chargingSteps(bands: Band[]) {
  const steps: ChargingStep[] = []
  for (const { track, basis, action, from, until, kWh, priceAUDPerKWh } of bands) {
    if (track !== 'charge' || basis !== 'routine') continue
    if (action !== 'free-refill' && action !== 'paid-refill') continue
    if (!priceAUDPerKWh || !kWh || !(Number(kWh) > 0)) continue
    steps.push({ action, from, until, kWh })
  }
  return steps.sort(
    (a, b) => Number(a.action === 'paid-refill') - Number(b.action === 'paid-refill'),
  )
}
