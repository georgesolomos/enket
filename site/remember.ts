import { z } from 'zod'
import { request } from '../src/national/request.ts'
import { label } from '../src/national/terms.ts'
import { homeFragment, readHome } from './home-link.ts'
import type { Settings } from './comparison.ts'
import type { EntryHome } from './model.ts'

export const savedHomeKey = 'enket.home'
const limit = z.number().min(0).max(100).multipleOf(0.01).optional()
const fields = request.shape
const homeFields = fields.home.shape
const batteryActions = z.strictObject({
  grid: z.enum(['never', 'free', 'worthwhile']),
  share: fields.saleSharePercent.unwrap(),
})
// Optional so a home saved before automatic saving keeps its stars and rates.
const comparison = z.strictObject({
  usage: z.strictObject({
    summerDailyKWh: homeFields.summerDailyKWh.unwrap(),
    winterDailyKWh: homeFields.winterDailyKWh.unwrap(),
    summerSolarKWh: homeFields.summerSolarKWh,
    winterSolarKWh: homeFields.winterSolarKWh,
  }),
  preferences: z.strictObject({
    routine: fields.strategy.removeDefault().or(z.literal('custom')),
    ...batteryActions.shape,
    custom: batteryActions.optional(),
  }),
  // Earlier records have neither answer. Both start unchecked.
  includeOffers: fields.includeOffers,
  payment: fields.payment.removeDefault(),
  rates: fields.usage.removeDefault(),
  filters: z.strictObject({
    noVppOnly: z.boolean(),
    freeHoursOnly: z.boolean(),
    eveningBoostOnly: z.boolean(),
    shortlistOnly: z.boolean(),
  }),
  order: z.strictObject({
    sort: fields.sort.removeDefault().exclude(['retailer']),
    descending: z.boolean(),
  }),
})
const record = z.strictObject({
  version: z.literal(1),
  home: z.string(),
  network: label,
  circuit: z.enum(['yes', 'no']),
  hiddenRetailers: request.shape.hiddenRetailers.removeDefault(),
  starred: request.shape.starredKeys.removeDefault(),
  system: z.strictObject({
    minimumPercent: z.int().min(0).max(100),
    inverterKW: limit,
    importLimitKW: limit,
    exportLimitKW: limit,
  }),
  manual: fields.manual,
  reference: fields.current,
  comparison: comparison.optional(),
})
export type Remembered = z.infer<typeof record>
type Device = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function readSaved(device: Device) {
  const raw = device.getItem(savedHomeKey)
  if (raw === null) return
  const saved = record.parse(JSON.parse(raw))
  const home = readHome(saved.home)
  if (
    !home ||
    (saved.manual && saved.reference) ||
    (saved.manual &&
      (saved.manual.postcode !== home.postcode || saved.manual.distributor !== saved.network))
  )
    throw Error('Incompatible home')
  return saved
}

// Explicit allowlist. Never serialise the whole request or the worker's reply.
export function saveHome(device: Device, home: EntryHome, network: string, options: Settings) {
  const { current, system, hiddenRetailers, starred, circuit } = options
  const { usage, preferences, includeOffers, payment, rates, filters, order } = options
  const saved = record.parse({
    version: 1,
    home: homeFragment(home),
    network,
    circuit,
    system,
    hiddenRetailers,
    starred,
    comparison: { usage, preferences, includeOffers, payment, rates, filters, order },
    reference: typeof current === 'string' ? current : undefined,
    manual: current && typeof current === 'object' ? current : undefined,
  })
  const raw = JSON.stringify(saved)
  device.setItem(savedHomeKey, raw)
  if (device.getItem(savedHomeKey) !== raw) throw Error('Save unavailable')
  return saved
}

export function forgetHome(device: Device) {
  device.removeItem(savedHomeKey)
  if (device.getItem(savedHomeKey) !== null) throw Error('Removal unavailable')
}

export function resumedSettings(options: Settings, saved: Remembered): Settings {
  const { manual, system, hiddenRetailers, starred, circuit } = saved
  return {
    ...options,
    ...saved.comparison,
    current: manual ?? saved.reference ?? null,
    system,
    hiddenRetailers,
    starred,
    circuit,
  }
}
