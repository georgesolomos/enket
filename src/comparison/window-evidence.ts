import { z } from 'zod'
import { priceUnits, scale } from '../billing/money.ts'
import { zero } from '../interpret/bands.ts'
import type { Interpretation } from '../interpret/rules.ts'
import { onDate } from '../opportunities/window.ts'
import { capture } from './compare.ts'

export const identity = capture.pick({ endpoint: true, sha256: true })
const clock = z.enum(['LOCAL', 'AEST'])
const path = z.string().startsWith('/')
const bandQuestion = z.strictObject({
  kind: z.enum(['charge', 'export']),
  path,
  allowance: z.enum(['daily', 'unknown', 'conflicting-periods']),
  tailPath: path.optional(),
  fairUseWh: z.int().positive().optional(),
})
export const study = identity
  .extend({
    planId: z.string().min(1),
    lastUpdated: z.iso.datetime({ offset: true }),
    distributor: z.string().min(1),
    reference: z.string().min(1),
    windowEnd: z.enum(['inclusive', 'exclusive']),
    clocks: clock
      .array()
      .min(1)
      .refine((c) => new Set(c).size === c.length),
    questions: z
      .array(z.union([bandQuestion, z.strictObject({ kind: z.literal('inclusive-export'), path })]))
      .min(1),
  })
  .strict()
export type WindowStudy = z.infer<typeof study>
export type Question = WindowStudy['questions'][number]

function toWholeWh(kWh: string) {
  if (!/^\d+(?:\.\d+)?$/.test(kWh)) return null
  const units = priceUnits(kWh)
  if (!units || (units * 1000n) % scale !== 0n) return null
  const wh = Number((units * 1000n) / scale)
  return Number.isSafeInteger(wh) ? wh : null
}
function localMinute(t: string) {
  const match = /^(1[0-2]|[1-9])(?::([0-5]\d))?([ap])m$/i.exec(t)
  if (!match) return null
  // 12 am is midnight and 12 pm is noon. Preserve half-hour starts.
  const hour = Number(match[1]) % 12
  const afternoon = match[3]!.toLowerCase() === 'p'
  return (hour + (afternoon ? 12 : 0)) * 60 + Number(match[2] ?? 0)
}

// Only a recognised whole clause can supply an inclusive reward hypothesis.
// Preserve its cents unit. Never add the underlying feed-in rate to it.
function incentive(plan: Interpretation, path: string, clock: 'LOCAL' | 'AEST') {
  const term = plan.unverifiedTerms.find((t) => t.path === path)
  if (clock !== 'LOCAL' || term?.kind !== 'inclusive-export') return null
  const startMinute = localMinute(term.fromLocal)
  const endMinute = localMinute(term.toLocal)
  if (startMinute === null || endMinute === null || endMinute <= startMinute) return null
  return {
    startMinute,
    endMinute,
    dailyWh: toWholeWh(term.dailyKWh),
    first: { path, inclusiveCentsPerKWh: term.centsPerKWh },
    tail: null,
    basis: 'unverified-incentive' as const,
  }
}

type Band = Interpretation['imports']['bands'][number]

/**
 * Only an explicit, matching export entry may supply a separate tail.
 * Coincident hours alone cannot establish tier order.
 */
function dailyTail(bands: Band[], band: Band, tailPath: string | undefined, selling: boolean) {
  const tailBand = tailPath ? bands.find((b) => b.path === tailPath) : band
  const index = tailPath ? 0 : 1
  if (
    !tailBand ||
    (tailPath &&
      (!selling ||
        band === tailBand ||
        band.rates.length !== 1 ||
        band.startDate !== tailBand.startDate ||
        band.endDate !== tailBand.endDate ||
        JSON.stringify(band.windows) !== JSON.stringify(tailBand.windows)))
  )
    return null
  const tail = tailBand.rates[index]
  if (
    tailBand.period !== 'P1D' ||
    tailBand.rates.length !== index + 1 ||
    tail?.measureUnit !== 'KWH' ||
    tail.volume !== undefined
  )
    return null
  return { path: tailBand.path + '/rates/' + index, unitPrice: tail.unitPrice }
}

/** Keep a timed hardware example when the daily tier cannot be established. */
export function resolveWindow(
  plan: Interpretation,
  q: Question,
  date: string,
  clock: 'LOCAL' | 'AEST',
  end: WindowStudy['windowEnd'],
) {
  if (q.kind === 'inclusive-export') return incentive(plan, q.path, clock)
  const selling = q.kind === 'export'
  const prices = selling ? plan.exports : plan.imports
  const band = prices.bands.find((b) => b.path === q.path)
  if (!band) return null
  const window = onDate(band, date, end, selling)
  const rate = band.rates[0]!
  if (!window) return null
  const usable = selling ? (priceUnits(rate.unitPrice) ?? 0n) > 0n : zero(rate.unitPrice)
  if (!usable) return null

  const first = { path: q.path + '/rates/0', unitPrice: rate.unitPrice }
  const hardwareOnly = {
    ...window,
    first,
    tail: null,
    dailyWh: null,
    basis: q.allowance === 'daily' ? ('unresolved-block' as const) : q.allowance,
  }

  // A recognised time alone supports a physical ceiling. Only daily
  // kWh evidence and a matching tail can establish the priced block.
  if (q.allowance !== 'daily' || band.period !== 'P1D') return hardwareOnly
  if (rate.volume === undefined || rate.measureUnit !== 'KWH') return hardwareOnly
  if (!selling) {
    const listed = plan.freeImport.some(
      (item) => item.path === first.path && item.status === 'listed',
    )
    if (!listed) return hardwareOnly
  }
  const dailyWh = toWholeWh(String(rate.volume))
  if (!dailyWh) return hardwareOnly

  const tail = dailyTail(prices.bands, band, q.tailPath, selling)
  if (!tail) return hardwareOnly
  return { ...window, dailyWh, first, tail, basis: 'daily-block' as const }
}
