// Independent monthly day, general use only. The private replay checks the
// revision, days and clock before passing local half-open hours to this rule.
import { z } from 'zod'
import {
  example,
  household,
  kWh,
  min,
  outputFor,
  quantity,
  request,
  firstTier,
  winterMiddayKW,
  type HomeRequest,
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
const slot = (t: string) => Number(t.slice(0, 2)) * 2 + Number(t.slice(3)) / 30
const show = (value: bigint) => quantity(value, 1)

export function juneCharging(
  input: HomeRequest,
  hours: z.infer<typeof window>,
  middayKW = winterMiddayKW,
) {
  return middayCharging(input, hours, 6, middayKW)
}

// Keep the load fixed across a clock change. Vary solar and its shoulder
// hours with the local calendar month (January = 1).
export function middayCharging(
  input: HomeRequest,
  hours: z.infer<typeof window>,
  month: number,
  middayKW = winterMiddayKW,
) {
  const { assumedDailyKWh, ...local } = window.parse(hours)
  const day = opportunity(input, local, month, middayKW)
  return {
    ...day.facts,
    assumedDailyKWh,
    conditional:
      assumedDailyKWh === null ? null : allocate(day, BigInt(assumedDailyKWh) * kWh).split,
  }
}

function opportunity(
  input: HomeRequest,
  { from, until, timer }: z.infer<typeof hoursSchema>,
  month: number,
  middayKW: number,
) {
  const settings = example(request.parse(input))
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
    const heating = i >= 22 && i < 30
    if (heating) house += f.midday / 8n
    const available = heating
      ? f.room / 8n
      : (i < 22 ? f.tenTo11Room : f.shoulderRoom - f.tenTo11Room) / 2n
    room += available
    // A narrower timer limits only the refill. The house still draws
    // from the same tier throughout the whole tariff window.
    if (i >= start && i < end) timedRoom += available
  }
  // House first over the entire window, even when an early charge could
  // take the first tier and leave later heating at the excess price.
  const physical = min(room, f.inputRoomAfterSolar)
  const useful = min(timedRoom, min(physical, f.needed))
  return {
    house,
    useful,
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

// Repeat the same June load and solar profile. All useful input serves
// the following evening and night, so only the tier balance can carry.
// An unknown opening balance supplies no split on either day.
export function junePair(
  input: HomeRequest,
  hours: z.infer<typeof hoursSchema>,
  inputAllowance: z.infer<typeof pairAllowance>,
  middayKW = winterMiddayKW,
) {
  const day = opportunity(input, hoursSchema.parse(hours), 6, middayKW)
  const allowance = pairAllowance.parse(inputAllowance)
  if (!allowance) return { ...day.facts, allowance, conditional: null }
  const daily = 'dailyKWh' in allowance
  const opening = daily
    ? BigInt(allowance.dailyKWh) * kWh
    : (BigInt(Math.round(allowance.sharedOpeningKWh * 100)) * kWh) / 100n
  const first = allocate(day, opening)
  const second = allocate(day, daily ? opening : first.remaining)
  const total = first.freeCharge + second.freeCharge
  return {
    ...day.facts,
    allowance,
    conditional: {
      first: first.split,
      second: second.split,
      totalChargeKWh: show(total),
      totalDeliveredKWh: show(outputFor(total)),
    },
  }
}
