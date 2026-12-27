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
const window = z
  .strictObject({
    from: time,
    until: time,
    timer: timer.optional(),
    assumedDailyKWh: z.int().nonnegative().nullable(),
  })
  .refine((w) => w.from < w.until)
  .refine((w) => !w.timer || (w.from <= w.timer.from && w.timer.until <= w.until))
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
  const settings = example(request.parse(input))
  const { from, until, assumedDailyKWh, timer } = window.parse(hours)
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
  const limit = assumedDailyKWh === null ? null : BigInt(assumedDailyKWh) * kWh
  const split = limit === null ? null : firstTier(limit, house, useful)
  return {
    from,
    until,
    ...(timer && { timer }),
    middayKW,
    assumedDailyKWh,
    gridCharging: settings.gridCharging,
    permission: 'unknown' as const,
    houseKWh: show(house),
    outsideHouseKWh: show(f.midday - house),
    solarChargeKWh: show(f.solarCharge),
    physicalInputKWh: show(physical),
    usefulInputKWh: show(useful),
    conditional: split
      ? {
          firstHouseKWh: show(split.freeHouse),
          excessHouseKWh: show(house - split.freeHouse),
          firstChargeKWh: show(split.freeCharge),
          deliveredFromChargeKWh: show(outputFor(split.freeCharge)),
          unusedKWh: show(limit! - split.freeHouse - split.freeCharge),
        }
      : null,
  }
}
