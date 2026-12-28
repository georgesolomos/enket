import { z } from 'zod'
import type { Profile } from '../profile.ts'
import { operation } from '../preferences.ts'

const quantity = z.int().nonnegative()
const windowState = z.strictObject({
  startWh: quantity.nullable(),
  inverterAvailableW: quantity.nullable(),
})
export const scenario = z.strictObject({
  label: z.string().trim().min(1),
  charge: windowState.extend({ houseImportW: quantity.nullable() }),
  export: windowState.extend({ netLoadW: z.int().nullable() }),
})
export type ScenarioDay = z.infer<typeof scenario>
export const action = z.strictObject({
  permitted: z.boolean().nullable(),
  operation: operation.nullable(),
  dailyWh: quantity.or(z.literal('uncapped')).nullable(),
})
type Action = z.infer<typeof action>
type Battery = NonNullable<Profile['battery']>

/** Keep the action open when missing evidence could change the answer. */
export const unresolved = (...reasons: string[]) => ({
  status: 'needs-confirmation' as const,
  reasons,
})
/** Record a known barrier to this action without excluding other uses of the plan. */
export const unavailable = (...reasons: string[]) => ({ status: 'unavailable' as const, reasons })

/**
 * Check equipment, owner choices and contract permission separately. A veto rules out the
 * action even if other answers are missing. Null means these checks passed, subject to the
 * remaining physical and tariff limits.
 */
export function permission(
  home: Profile,
  side: 'gridCharging' | 'batteryExport',
  terms: Pick<Action, 'operation' | 'permitted'>,
) {
  const prefs = home.operatingPreferences
  const enabled =
    side === 'gridCharging' ? home.battery?.gridChargingEnabled : home.battery?.exportEnabled
  if (!enabled) return unavailable('Battery action is not enabled')
  if (prefs?.[side] === 'decline') return unavailable('Owner declines ' + side)
  if (terms.permitted === false) return unavailable('Contract excludes ' + side)
  if (terms.operation && prefs && !prefs.willingness.includes(terms.operation))
    return unavailable('Owner excludes ' + terms.operation)
  const reasons: string[] = []
  if (prefs?.[side] !== 'allow') reasons.push('Confirm owner consent for ' + side)
  if (!terms.operation) reasons.push('Confirm operating mode')
  if (terms.permitted === null) reasons.push('Confirm contract permission for ' + side)
  return reasons.length ? unresolved(...reasons) : null
}

/**
 * Represent a validated efficiency as an exact decimal ratio so floating-point error
 * cannot remove a whole Wh when a physical limit is rounded down.
 */
export function ratio(value: number) {
  const [mantissa, exponent] = value.toString().split('e')
  const [whole, fraction = ''] = mantissa!.split('.')
  return { n: BigInt(whole + fraction), d: 10n ** BigInt(fraction.length - Number(exponent ?? 0)) }
}
function wholeWh(n: bigint, d: bigint) {
  const value = n <= 0n ? 0 : Number(n / d)
  if (!Number.isSafeInteger(value)) throw Error('Energy exceeds safe whole Wh')
  return value
}

/**
 * Convert whole watts over whole minutes to usable whole Wh. Round down and clamp negative
 * headroom to zero so a bound never overstates capacity.
 */
export function durationWh(power: number, minutes: number) {
  return wholeWh(BigInt(power) * BigInt(minutes), 60n)
}
function allowance(dailyWh: number | 'uncapped', otherW: number, minutes: number) {
  if (dailyWh === 'uncapped') return {}
  const remaining = wholeWh(BigInt(dailyWh) * 60n - BigInt(otherW) * BigInt(minutes), 60n)
  return { allowance: remaining }
}
function limit(limitsWh: Record<string, number>) {
  const wh = Math.min(...Object.values(limitsWh))
  return { wh, limitsWh, binding: Object.keys(limitsWh).filter((k) => limitsWh[k] === wh) }
}
function missing(inputs: Record<string, unknown>) {
  return unresolved(
    ...Object.keys(inputs)
      .filter((k) => inputs[k] == null)
      .map((k) => 'Confirm ' + k),
  )
}

/**
 * Bound AC charging Wh after household imports consume connection capacity and allowance.
 * Only energy left after restoring the reserve and accounting for losses can serve later
 * demand. Unknown limits require confirmation.
 */
export function chargeBound(
  site: Profile['site'],
  battery: Battery,
  state: ScenarioDay['charge'],
  dailyWh: Action['dailyWh'],
  minutes: number,
) {
  const { startWh, inverterAvailableW, houseImportW } = state
  const { importLimitW } = site
  if (
    startWh === null ||
    inverterAvailableW === null ||
    importLimitW == null ||
    houseImportW === null ||
    dailyWh === null
  )
    return missing({ ...state, importLimitW, dailyWh })
  const charge = ratio(battery.chargeEfficiency)
  const discharge = ratio(battery.dischargeEfficiency)
  const bound = limit({
    charger: durationWh(battery.maxChargeW, minutes),
    inverter: durationWh(inverterAvailableW, minutes),
    connection: durationWh(importLimitW - houseImportW, minutes),
    headroom: wholeWh(BigInt(battery.usableWh - startWh) * charge.d, charge.n),
    ...allowance(dailyWh, houseImportW, minutes),
  })
  const stored = BigInt(bound.wh) * charge.n
  const restore = BigInt(Math.max(0, battery.reserveWh - startWh)) * charge.d
  return {
    status: 'bounded' as const,
    ...bound,
    storedWh: wholeWh(stored, charge.d),
    deliverableWh: wholeWh((stored - restore) * discharge.n, charge.d * discharge.d),
  }
}

/**
 * Bound AC battery exports in whole Wh after serving demand and allowing for existing
 * solar exports. Negative net load represents surplus. The result is a physical ceiling
 * and cannot establish export rights.
 */
export function exportBound(
  site: Profile['site'],
  battery: Battery,
  state: ScenarioDay['export'],
  dailyWh: Action['dailyWh'],
  minutes: number,
) {
  const { startWh, inverterAvailableW, netLoadW } = state
  const { exportLimitW } = site
  if (
    startWh === null ||
    inverterAvailableW === null ||
    exportLimitW === null ||
    netLoadW === null ||
    dailyWh === null
  )
    return missing({ ...state, exportLimitW, dailyWh })
  const load = Math.max(0, netLoadW)
  const surplus = Math.max(0, -netLoadW)
  // The existing solar flow also uses inverter capacity when the two sources share a site
  // limit.
  const inverter =
    site.totalInverterW == null
      ? inverterAvailableW
      : Math.min(inverterAvailableW, site.totalInverterW - surplus)
  const discharge = ratio(battery.dischargeEfficiency)
  const available = BigInt(startWh - battery.reserveWh) * discharge.n
  const household = BigInt(load) * BigInt(minutes) * discharge.d
  const bound = limit({
    discharge: durationWh(battery.maxDischargeW - load, minutes),
    inverter: durationWh(inverter - load, minutes),
    connection: durationWh(exportLimitW - surplus, minutes),
    aboveReserve: wholeWh(available * 60n - household, 60n * discharge.d),
    ...allowance(dailyWh, surplus, minutes),
  })
  return { status: 'bounded' as const, ...bound }
}
