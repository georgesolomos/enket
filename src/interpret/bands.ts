import { z } from 'zod'
import type { Detail } from '../ingest/source.ts'

// Keep the source boundaries. EME and VEC use different end-minute conventions.
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/)
export const windows = z
  .array(
    z.object({
      days: z
        .array(z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']))
        .min(1)
        .refine((days) => new Set(days).size === days.length),
      startTime: time.refine((t) => t !== '24:00'),
      endTime: time,
    }),
  )
  .min(1)
const block = z.object({
  period: z.string().optional(),
  rates: z
    .array(
      z.object({
        unitPrice: z.string().regex(/^-?\d+(?:\.\d+)?$/),
        measureUnit: z.literal('KWH').optional(),
        volume: z.number().positive().optional(),
      }),
    )
    .min(1),
})
const group = z.looseObject({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  scheme: z.string().optional(),
  payerType: z.string().optional(),
})
const objects = z.array(z.record(z.string(), z.unknown()))
export type Band = z.infer<typeof block> & {
  path: string
  startDate?: string | undefined
  endDate?: string | undefined
  payerType?: string | undefined
  scheme?: string | undefined
  windows: z.infer<typeof windows> | null
}
export type Issue = { path: string; reason: string }
export const missingUnit = 'Confirm missing rate unit'
/** Recognise a literal decimal zero. A tiny positive charge must never qualify as free. */
export const zero = (s: string) => /^-?0+(?:\.0+)?$/.test(s)

function readBand(
  part: Record<string, unknown>,
  path: string,
  windowKey: string | null,
  dates: z.infer<typeof group>,
  issues: Issue[],
) {
  const { startDate, endDate, payerType, scheme } = dates
  const rates = block.safeParse(part)
  const span = windowKey === null ? null : windows.safeParse(part[windowKey])
  if (!rates.success || (span && !span.success)) {
    issues.push({ path, reason: 'Invalid price, unit, volume or window' })
    return null
  }
  const band = {
    ...rates.data,
    path,
    startDate,
    endDate,
    payerType,
    scheme,
    windows: span?.data ?? null,
  }
  if (rates.data.rates.some((r) => !r.measureUnit)) issues.push({ path, reason: missingUnit })
  if (rates.data.rates.some((r) => !zero(r.unitPrice) && Math.abs(Number(r.unitPrice)) <= 0.000001))
    issues.push({ path, reason: 'Confirm near-zero price before treating it as free' })
  return band
}

const tariffFields = {
  import: {
    key: 'tariffPeriod',
    single: 'singleRate',
    timed: 'timeOfUseRates',
    windowKey: 'timeOfUse',
    discriminator: 'rateBlockUType',
  },
  export: {
    key: 'solarFeedInTariff',
    single: 'singleTariff',
    timed: 'timeVaryingTariffs',
    windowKey: 'timeVariations',
    discriminator: 'tariffUType',
  },
} as const

/**
 * Retain each source path and original end minute for network-specific checks.
 * Report malformed blocks independently so valid neighbouring bands survive.
 */
export function extract(c: Detail['electricityContract'], side: 'import' | 'export') {
  const { key, single, timed, windowKey, discriminator } = tariffFields[side]
  const base = '/electricityContract/' + key
  const issues: Issue[] = []
  const bands: Band[] = []
  const list = objects.safeParse(c[key] === undefined ? [] : c[key])
  if (!list.success) issues.push({ path: base, reason: 'Malformed tariff list' })
  for (const [index, value] of (list.data ?? []).entries()) {
    const parent = base + '/' + index
    const parsed = group.safeParse(value)
    if (!parsed.success) {
      issues.push({ path: parent, reason: 'Malformed tariff group' })
      continue
    }
    const kind = value[discriminator]
    if (kind === 'demandCharges' && side === 'import') continue
    if (kind !== single && kind !== timed) {
      issues.push({ path: parent, reason: 'Unsupported tariff type' })
      continue
    }
    const parts = objects.safeParse(kind === single ? [value[single]] : value[timed])
    if (!parts.data?.length) {
      issues.push({ path: parent, reason: 'Missing rate block' })
      continue
    }
    for (const [i, part] of parts.data.entries()) {
      const path = parent + '/' + kind + (kind === single ? '' : '/' + i)
      const band = readBand(part, path, kind === single ? null : windowKey, parsed.data, issues)
      if (band) bands.push(band)
    }
  }
  return { bands, issues }
}
