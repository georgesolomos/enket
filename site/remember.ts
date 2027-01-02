import { z } from 'zod'
import { request } from '../src/national/request.ts'
import { label } from '../src/national/terms.ts'
import { homeFragment, readHome } from './home-link.ts'
import type { Settings } from './comparison.ts'
import type { EntryHome } from './model.ts'

const key = 'enket.home'
const limit = z.number().min(0).max(100).multipleOf(0.01).optional()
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
  manual: request.shape.manual,
})
export type Remembered = z.infer<typeof record>
type Device = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function readSaved(device: Device) {
  const raw = device.getItem(key)
  if (raw === null) return
  const saved = record.parse(JSON.parse(raw))
  const home = readHome(saved.home)
  if (
    !home ||
    (saved.manual &&
      (saved.manual.postcode !== home.postcode || saved.manual.distributor !== saved.network))
  )
    throw Error('Incompatible home')
  return saved
}

// Explicit allowlist. Never serialise the whole request or the worker's reply.
export function saveHome(device: Device, home: EntryHome, network: string, options: Settings) {
  const { current, system, hiddenRetailers, starred, circuit } = options
  const saved = record.parse({
    version: 1,
    home: homeFragment(home),
    network,
    circuit,
    system,
    hiddenRetailers,
    starred,
    manual: current && typeof current === 'object' ? current : undefined,
  })
  const raw = JSON.stringify(saved)
  device.setItem(key, raw)
  if (device.getItem(key) !== raw) throw Error('Save unavailable')
  return saved
}

export function forgetHome(device: Device) {
  device.removeItem(key)
  if (device.getItem(key) !== null) throw Error('Removal unavailable')
}

export function resumedSettings(options: Settings, saved: Remembered): Settings {
  const { manual, system, hiddenRetailers, starred, circuit } = saved
  return { ...options, current: manual ?? null, system, hiddenRetailers, starred, circuit }
}
