// Independent June day, general use only. The private replay checks the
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
const window = z
  .strictObject({
    from: time,
    until: time,
    assumedDailyKWh: z.int().nonnegative().nullable(),
  })
  .refine((w) => w.from < w.until)
const load = z.number().nonnegative().max(6).multipleOf(0.01)
const slot = (t: string) => Number(t.slice(0, 2)) * 2 + Number(t.slice(3)) / 30
const show = (value: bigint) => quantity(value, 1)

export function juneCharging(
  input: HomeRequest,
  hours: z.infer<typeof window>,
  middayKW = winterMiddayKW,
) {
  const settings = example(request.parse(input))
  const { from, until, assumedDailyKWh } = window.parse(hours)
  // Month is zero-based. Use the ordinary evening schedule.
  const f = household(settings, 5, undefined, load.parse(middayKW))
  let house = 0n,
    room = 0n
  for (let i = slot(from); i < slot(until); i++) {
    if (i < 22) room += f.tenTo11Room / 2n
    else if (i < 30) {
      house += f.midday / 8n
      room += f.room / 8n
    } else room += (f.shoulderRoom - f.tenTo11Room) / 2n
  }
  // House first over the entire window, even when an early charge could
  // take the first tier and leave later heating at the excess price.
  const physical = min(room, f.inputRoomAfterSolar)
  const useful = min(physical, f.needed)
  const limit = assumedDailyKWh === null ? null : BigInt(assumedDailyKWh) * kWh
  const split = limit === null ? null : firstTier(limit, house, useful)
  return {
    from,
    until,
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
