import { localWindow } from '../calendar.ts'
import { aud, energy, min, quantity, rate } from './day.ts'
import type { Settings } from './request.ts'
import type { Shift } from './terms.ts'

/** Move at most 6 kWh between two reviewed one-hour slots. Compare
 * listed numbers conditionally when units are missing. Price only the
 * raw energy component. A simultaneous demand charge stays unresolved. */
export function shiftDay(r: Shift, s: Settings) {
  const holds = ['energy-component-only']
  if (r.unit === 'missing') holds.push('missing-unit')
  if (r.demandCharge) holds.push('demand-charge')
  const local = (from: string, until: string) =>
    s.zone && localWindow(r, r.date, { from, until, clock: r.clock }, s.zone)
  const noon = local('12:00', '13:00'),
    evening = local('18:00', '19:00')
  if (!noon || !evening) return { holds: [...holds, 'revision'], comparison: null }
  const load = energy(Math.min(s.eveningKWh, 6))
  const moved = s.importLimitKW === undefined ? load : min(load, energy(s.importLimitKW))
  if (!moved) return { holds: [...holds, 'no-movable-load'], comparison: null }
  const difference = rate(r.noon) - rate(r.evening)
  let signal = 'same-price'
  if (difference < 0n) signal = 'lower-at-noon'
  if (difference > 0n) signal = 'higher-at-noon'
  const component = (price: string) =>
    r.unit === 'missing' ? null : aud(rate(price) * moved * 10n)
  return {
    holds,
    comparison: {
      noon,
      evening,
      signal,
      kWh: quantity(moved),
      noonAUD: component(r.noon),
      eveningAUD: component(r.evening),
    },
  }
}
