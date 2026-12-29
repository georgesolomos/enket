import { z } from 'zod'
import { instant, price } from './catalogue.ts'

export const postcode = z.string().regex(/^\d{4}$/)
export const digest = z.string().regex(/^[0-9a-f]{64}$/)
const identity = {
  endpoint: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z
    .string()
    .min(1)
    .max(120)
    .regex(/^[^\r\n]+$/)
    .refine((name) => name.trim() === name),
  lastUpdated: instant,
  effectiveFrom: instant,
  effectiveTo: instant.nullable(),
  reviewedOn: z.iso.date(),
  sha256: digest,
  keys: z.record(postcode, digest).refine((keys) => Object.keys(keys).length > 0),
  listedExportUnitPrice: price,
}

const monthDay = z.string().refine((day) => z.iso.date().safeParse('2000-' + day).success)
const season = z.strictObject({ from: monthDay, through: monthDay })

// A partition of the leap year also covers ordinary years. Include the
// November–March wrap and reject overlaps or omissions away from example days.
function fullYear(seasons: readonly z.infer<typeof season>[]) {
  if (new Set(seasons.map((s) => s.from)).size !== seasons.length) return false
  const ordered = seasons.toSorted((a, b) => a.from.localeCompare(b.from))
  return ordered.every(({ through }, i) => {
    const next = new Date('2000-' + through + 'T00:00:00Z')
    if (!Number.isFinite(next.getTime())) return false
    next.setUTCDate(next.getUTCDate() + 1)
    return next.toISOString().slice(5, 10) === ordered[(i + 1) % ordered.length]!.from
  })
}
const seasons = z.array(season).min(1).refine(fullYear).readonly()
const access = ['smart-meter', 'network-tariff', 'battery-access', 'export-agreement'] as const
function checks(required: readonly string[], optional: readonly string[] = []) {
  const allowed = new Set([...required, ...optional])
  return z
    .array(z.string())
    .refine(
      (items) =>
        new Set(items).size === items.length &&
        required.every((check) => items.includes(check)) &&
        items.every((item) => allowed.has(item)),
    )
    .readonly()
}
const daily = {
  volume: z.literal(24),
  period: z.literal('P1D'),
  until: z.literal('14:00'),
}
const solarSharer = z
  .strictObject({
    ...identity,
    basis: z.literal('solar-sharer'),
    offerType: z.literal('STANDING'),
    planId: z.string().regex(/^[A-Z0-9]+SRE2@EME$/),
    distributor: z.enum(['Ausgrid', 'Energex']),
    city: z.enum(['Sydney', 'Brisbane']),
    zone: z.enum(['Australia/Sydney', 'Australia/Brisbane']),
    meterTypes: z
      .array(z.enum(['Type 4', 'Type 4a']))
      .min(1)
      .refine((m) => new Set(m).size === m.length)
      .readonly(),
    listedClock: z.enum(['LOCAL', 'AEST']),
    checks: checks([...access, 'solar-sharer-opt-in'], ['clock-discrepancy']),
    seasons,
    window: z.strictObject({
      ...daily,
      from: z.literal('11:00'),
      sourceEnd: z.literal('13:59'),
      end: z.literal('inclusive'),
      unit: z.literal('KWH'),
      unitPrice: z.literal('0.00'),
    }),
    exportDates: z
      .strictObject({ from: z.iso.date(), through: z.iso.date() })
      .refine((d) => d.from <= d.through)
      .nullable(),
    exportAUDPerKWh: price,
  })
  .refine((r) => {
    const city = r.distributor === 'Ausgrid' ? 'Sydney' : 'Brisbane'
    const mismatch = city === 'Sydney' && r.listedClock === 'AEST'
    return (
      r.city === city &&
      r.zone === 'Australia/' + city &&
      r.checks.includes('clock-discrepancy') === mismatch &&
      r.listedExportUnitPrice === r.exportAUDPerKWh
    )
  })

const victoria = {
  ...identity,
  distributor: z.literal('AusNet Services (electricity)'),
  city: z.literal('Melbourne'),
  zone: z.literal('Australia/Melbourne'),
  meterTypes: z.null(),
  exportAUDPerKWh: z.null(),
  exportDates: z.null(),
}
const vicWindow = {
  ...daily,
  sourceEnd: z.literal('14:00'),
  end: z.literal('exclusive'),
  unit: z.null(),
}
const standing = z.strictObject({
  ...victoria,
  basis: z.literal('midday-power-saver'),
  offerType: z.literal('STANDING'),
  planId: z.string().regex(/^[A-Z0-9]+SR@VEC$/),
  listedClock: z.literal('AEST'),
  checks: checks([
    ...access,
    'missing-unit',
    'remotely-read-meter',
    'standing-offer-consent',
    'clock-discrepancy',
    'extra-hour-unverified',
  ]),
  seasons: z
    .array(season.extend({ start: z.enum(['10:00', '11:00']) }))
    .min(1)
    .refine(fullYear)
    .readonly(),
  window: z.strictObject({ ...vicWindow, unitPrice: z.literal('0.00') }),
})
const disputed = z.strictObject({
  ...victoria,
  basis: z.literal('disputed'),
  offerType: z.literal('MARKET'),
  planId: z.string().regex(/^[A-Z0-9]+MR@VEC$/),
  listedClock: z.literal('LOCAL'),
  checks: checks([
    ...access,
    'missing-unit',
    'confirm-eligibility',
    'conflicting-free-claim',
    'confirm-hours',
    'conditional-direct-debit',
    'variable-export-missing-unit',
  ]),
  seasons,
  window: z.strictObject({
    ...vicWindow,
    from: z.literal('11:00'),
    unitPrice: price.refine((p) => /[1-9]/.test(p)),
  }),
  incentive: z.strictObject({
    dailyKWh: z.literal(24),
    from: z.literal('11:00'),
    until: z.literal('14:00'),
    clock: z.literal('LOCAL'),
    controlledLoad: z.literal(false),
  }),
})

// Only reviewed shapes understood by the existing calendar and charging rules.
export const regionalReview = z
  .discriminatedUnion('basis', [solarSharer, standing, disputed])
  .refine((r) => r.effectiveTo === null || Date.parse(r.effectiveFrom) < Date.parse(r.effectiveTo))
  // Review days in this sample are UTC calendar dates.
  .refine((r) => Date.parse(r.lastUpdated) < Date.parse(r.reviewedOn) + 86400000)
export type RegionalReview = z.infer<typeof regionalReview>
