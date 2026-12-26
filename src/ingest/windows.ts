import { z } from 'zod'
import { price } from '../home/catalogue.ts'
import { windows, type Band } from '../interpret/bands.ts'
import type { Detail } from './source.ts'

export function requiresSystems(c: Detail['electricityContract']) {
  const types = z
    .array(z.object({ type: z.string() }))
    .parse(c['eligibility'])
    .map((e) => e.type)
  return ['EXISTING_SOLAR', 'EXISTING_BATTERY', 'EXISTING_SMART_METER'].every((type) =>
    types.includes(type),
  )
}

// EME inclusive end minutes, including the overnight outside band.
export function daily(spans: Band['windows'], ...expected: string[]) {
  return (
    spans?.length === expected.length &&
    expected.every((pair) =>
      spans.some(
        (w) =>
          w.days.length === 7 &&
          new Set(w.days).size === 7 &&
          w.startTime + '-' + w.endTime === pair,
      ),
    )
  )
}

export const timed = (period: 'P1D' | 'P1Y') =>
  z.array(
    z.object({
      payerType: z.literal('RETAILER'),
      scheme: z.literal('OTHER'),
      startDate: z.never().optional(),
      endDate: z.never().optional(),
      tariffUType: z.literal('timeVaryingTariffs'),
      singleTariff: z.never().optional(),
      timeVaryingTariffs: z.tuple([
        z.object({
          period: z.literal(period),
          timeVariations: windows,
          rates: z.tuple([
            z.object({
              measureUnit: z.literal('KWH'),
              volume: z.literal(15).optional(),
              unitPrice: price.nullable().catch(null).optional(),
            }),
          ]),
        }),
      ]),
    }),
  )
