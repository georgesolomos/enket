import { displayAUD, priceUnits, scale } from '../../src/billing/money.ts'
import { energy } from '../format.ts'
import type { DetailHome } from './details.ts'
import type { Band, Row } from '../model.ts'

type WinterPlan = Pick<Row, 'label' | 'blocks'> & {
  winter?:
    | Pick<NonNullable<Row['winter']>, 'netAUD' | 'peakKWh' | 'freeHouseKWh'>
    | null
    | undefined
  timeline: { period: string; bands: Band[] }[]
}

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

/** Describe the winter timer for this exact revision. A held day, blocked
 * plan, or missing charge amount cannot support a timer. */
export function winterCharging(
  winter: WinterPlan,
  { solar, importLimitKW }: Pick<DetailHome, 'solar' | 'importLimitKW'>,
) {
  const day = winter.winter
  if (!day || day.netAUD.status === 'held' || winter.blocks.length) return

  const bands = winter.timeline.find((t) => t.period === 'winter')?.bands ?? []
  const steps = chargingSteps(bands)
  if (!steps.length) return
  const peak = bands.find((b) => b.action === 'peak')
  let note = ''
  if (solar && Number(day.peakKWh) > 0)
    note = 'Buy the remaining ' + energy(day.peakKWh) + ' in the evening.'
  else if (solar) note = 'Keep it for tonight.'
  else if (peak?.kWh && Number(peak.kWh) > 0)
    note =
      'Buy the remaining ' +
      energy(peak.kWh) +
      ' at ' +
      peak.from +
      '\u2060–\u2060' +
      peak.until +
      '.'
  return {
    title: 'Winter charging with ' + winter.label,
    steps,
    note,
    allowance: sharedAllowance(winter, importLimitKW),
  }
}

function sharedAllowance(winter: WinterPlan, importLimitKW: number | undefined) {
  const window = winter.timeline
    .find((t) => t.period === 'winter')
    ?.bands.find((b) => b.action === 'free-refill')?.tier
  const house = winter.winter?.freeHouseKWh
  if (!window || window.firstKWh == null || house == null) return undefined
  const used = energy(house).replace(' ', ' ')
  const allowance = 'Your home uses ' + used + ' of the shared ' + window.firstKWh + ' kWh.'
  if (importLimitKW === undefined) return allowance
  return (
    allowance + ' The ' + importLimitKW + ' kW import limit covers home use and charging together.'
  )
}
