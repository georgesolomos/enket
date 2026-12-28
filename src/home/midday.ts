// These examples cover general use. Callers must resolve the revision and convert contract
// hours to half-open local windows before comparing timers.
import { z } from 'zod'
import { minuteOfDay } from '../billing/clock.ts'
import {
  example,
  household,
  inputFor,
  kWh,
  laterDemand,
  min,
  outputFor,
  quantity,
  request,
  firstTier,
  winterMiddayKW,
  type HomeRequest,
  type Settings,
  middaySlot,
  storedSaleVeto,
} from './day.ts'

const time = z.string().regex(/^1[0-5]:(00|30)$|^16:00$/)
const timer = z.strictObject({ from: time, until: time }).refine((w) => w.from < w.until)
const hoursSchema = z
  .strictObject({
    from: time,
    until: time,
    timer: timer.optional(),
  })
  .refine((w) => w.from < w.until)
  .refine((w) => !w.timer || (w.from <= w.timer.from && w.timer.until <= w.until))
const limit = z.int().nonnegative()
const window = hoursSchema.safeExtend({ assumedDailyKWh: limit.nullable() })
const pairAllowance = z
  .union([
    z.strictObject({ dailyKWh: limit }),
    z.strictObject({
      sharedOpeningKWh: z
        .number()
        .nonnegative()
        .max(Number.MAX_SAFE_INTEGER / 100)
        .multipleOf(0.01),
    }),
  ])
  .nullable()
const load = z.number().nonnegative().max(6).multipleOf(0.01)
const slot = (t: string) => minuteOfDay(t) / 30
const show = (value: bigint) => quantity(value, 1)

/**
 * Use the same June solar profile across offers so changes in refill room reflect the
 * tariff window or the supplied midday load in kW.
 */
export function juneCharging(
  input: HomeRequest,
  hours: z.infer<typeof window>,
  middayKW = winterMiddayKW,
) {
  return middayCharging(input, hours, 6, middayKW)
}

/**
 * Compare local timers at a fixed midday load. The calendar month (January = 1) determines
 * how much solar competes for charging room, including in the shoulder hours.
 */
export function middayCharging(
  input: HomeRequest,
  hours: z.infer<typeof window>,
  month: number,
  middayKW = winterMiddayKW,
) {
  return chargingDay(example(request.parse(input)), hours, month, middayKW)
}

/**
 * Give the house first use of the whole tariff window. A shorter timer
 * restricts only the battery. A null allowance leaves physical limits visible.
 */
export function chargingDay(
  settings: Settings,
  hours: z.infer<typeof window>,
  month: number,
  middayKW = winterMiddayKW,
) {
  const { assumedDailyKWh, ...local } = window.parse(hours)
  const day = opportunity(settings, local, month, middayKW)
  return {
    ...day.facts,
    assumedDailyKWh,
    conditional:
      assumedDailyKWh === null ? null : allocate(day, BigInt(assumedDailyKWh) * kWh).split,
  }
}

function opportunity(
  settings: Settings,
  { from, until, timer }: z.infer<typeof hoursSchema>,
  month: number,
  middayKW: number,
) {
  const start = slot(timer?.from ?? from)
  const end = slot(timer?.until ?? until)
  const f = household(
    settings,
    z.int().min(1).max(12).parse(month) - 1,
    undefined,
    load.parse(middayKW),
  )
  let house = 0n,
    room = 0n,
    timedRoom = 0n
  for (let i = slot(from); i < slot(until); i++) {
    const halfHour = middaySlot(f, i)
    house += halfHour.house
    room += halfHour.room
    if (i >= start && i < end) timedRoom += halfHour.room
  }
  // Reserve the whole window’s heating demand so early charging cannot push later household
  // use into the excess tier.
  const physical = min(room, f.inputRoomAfterSolar)
  const useful = min(timedRoom, min(physical, f.needed))
  return {
    house,
    useful,
    timedRoom,
    settings,
    f,
    facts: {
      from,
      until,
      ...(timer && { timer }),
      middayKW,
      gridCharging: settings.gridCharging,
      permission: 'unknown' as const,
      houseKWh: show(house),
      outsideHouseKWh: show(f.midday - house),
      solarChargeKWh: show(f.solarCharge),
      physicalInputKWh: show(physical),
      usefulInputKWh: show(useful),
    },
  }
}

function allocate({ house, useful }: ReturnType<typeof opportunity>, balance: bigint) {
  const { freeHouse, freeCharge } = firstTier(balance, house, useful)
  const remaining = balance - freeHouse - freeCharge
  return {
    remaining,
    freeCharge,
    split: {
      firstHouseKWh: show(freeHouse),
      excessHouseKWh: show(house - freeHouse),
      firstChargeKWh: show(freeCharge),
      deliveredFromChargeKWh: show(outputFor(freeCharge)),
      unusedKWh: show(remaining),
    },
  }
}

/**
 * Repeat the June profile to isolate the effect of the allowance reset. A shared tier
 * needs a known opening balance before either day can be allocated free energy.
 */
export function junePair(
  input: HomeRequest,
  hours: z.infer<typeof hoursSchema>,
  inputAllowance: z.infer<typeof pairAllowance>,
  middayKW = winterMiddayKW,
) {
  return chargingPair(example(request.parse(input)), hours, inputAllowance, middayKW)
}

/**
 * Compare two June days with identical demand. Only a shared tier carries
 * its remaining balance to day two. Report AC input and delivered kWh separately.
 */
export function chargingPair(
  settings: Settings,
  hours: z.infer<typeof hoursSchema>,
  inputAllowance: z.infer<typeof pairAllowance>,
  middayKW = winterMiddayKW,
) {
  const day = opportunity(settings, hoursSchema.parse(hours), 6, middayKW)
  const allowance = pairAllowance.parse(inputAllowance)
  if (!allowance) return { ...day.facts, allowance, conditional: null }
  const daily = 'dailyKWh' in allowance
  const opening = daily
    ? BigInt(allowance.dailyKWh) * kWh
    : (BigInt(Math.round(allowance.sharedOpeningKWh * 100)) * kWh) / 100n
  const first = allocate(day, opening)
  const second = allocate(day, daily ? opening : first.remaining)
  const total = first.freeCharge + second.freeCharge
  // Count stored solar as well as the refill. Keep the full household
  // demand even if a small battery or inverter limits the charge target.
  const shortfall = (grid: bigint) => show(laterDemand - outputFor(day.f.solarCharge + grid))
  return {
    ...day.facts,
    allowance,
    conditional: {
      first: first.split,
      second: second.split,
      firstShortfallKWh: shortfall(first.freeCharge),
      secondShortfallKWh: shortfall(second.freeCharge),
      totalChargeKWh: show(total),
      totalDeliveredKWh: show(outputFor(total)),
    },
  }
}

const juneWindow = z.strictObject({
  from: z.enum(['11:00', '12:00']),
  until: z.literal('15:00'),
  assumedDailyKWh: limit.nullable(),
})

/**
 * Test whether selling one morning kWh and refilling at midday can still cover the June
 * evening and overnight demand.
 */
export function juneDiversion(input: HomeRequest, hours: z.infer<typeof juneWindow>) {
  return diversion(example(request.parse(input)), hours)
}

/**
 * Compare mutually exclusive uses of the same AC kWh. Selling it requires a full
 * replacement refill for home use. Waiting for the evening sale also requires storage
 * space above reserve.
 */
export function diversion(settings: Settings, hours: z.infer<typeof juneWindow>) {
  const { assumedDailyKWh, ...local } = juneWindow.parse(hours)
  const day = opportunity(settings, local, 6, winterMiddayKW)
  const { f, timedRoom, house } = day
  const facts = {
    ...local,
    assumedDailyKWh,
    solarKW: settings.solarKW,
    usableKWh: settings.usableKWh,
    houseKWh: day.facts.houseKWh,
    outsideHouseKWh: day.facts.outsideHouseKWh,
    gridCharging: settings.gridCharging,
    permission: day.facts.permission,
    reserveKWh: settings.reserveKWh,
    storedSales: settings.storedSales,
    directPermission: 'unknown' as const,
    storedPermission: 'unknown' as const,
  }
  const hold = (reason: string) => ({ ...facts, reason, keep: null, direct: null, evening: null })
  if (!settings.solarKW || !settings.usableKWh) return hold('equipment')
  if (settings.gridCharging === 'decline') return hold('grid-declined')
  if (assumedDailyKWh === null) return hold('unknown-allowance')
  // Only compare a complete 8 kWh evening and 4 kWh overnight refill.
  // At 2 kW or more the inverter also covers 0.9025 kWh at 20:30–21:00.
  const target = inputFor(f.peakTarget + f.nightTarget)
  if (settings.inverterOperatingKW < 2 || f.inputRoomAfterSolar + f.solarCharge < target)
    return hold('home-and-reserve')
  if (f.solarCharge < kWh) return hold('insufficient-solar')
  const { freeCharge } = firstTier(BigInt(assumedDailyKWh) * kWh, house, timedRoom)
  const refill = target - f.solarCharge
  const keptRefill = min(refill, freeCharge)
  const keep = {
    solarForHomeKWh: show(f.solarCharge),
    gridForHomeKWh: show(keptRefill),
    shortfallKWh: show(outputFor(refill - keptRefill)),
  }
  // When midday PV exceeds the load there is no simultaneous grid refill.
  // Otherwise all of the solar charge comes from 09:00–11:00.
  if (freeCharge < refill + kWh)
    return { ...facts, keep, reason: 'insufficient-refill', direct: null, evening: null }
  const home = {
    solarForHomeKWh: show(f.solarCharge - kWh),
    gridForHomeKWh: show(refill + kWh),
    deliveredToHomeKWh: show(outputFor(target)),
  }
  const direct = { ...home, directSolarKWh: '1' }
  let reason = null
  if (storedSaleVeto(settings)) reason = 'stored-sale-off'
  else if (f.inputRoomAfterSolar < refill + kWh) reason = 'storage-room'
  const evening = reason
    ? null
    : {
        ...home,
        solarForSaleKWh: '1',
        storedSolarExportKWh: show(outputFor(kWh)),
      }
  return { ...facts, keep, reason, direct, evening }
}
