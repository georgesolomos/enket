import { z } from 'zod'
import { digest } from './regional-review.ts'
import { manifest } from './regions.ts'

// A rollback advances the publication sequence without resetting the catalogue clock.
export const pointer = z
  .strictObject({
    schema: z.literal('static-1'),
    sequence: z.int().positive(),
    snapshot: digest,
    previous: digest.nullable(),
  })
  .refine((p) => (p.sequence === 1) === (p.previous === null) && p.previous !== p.snapshot)

export const snapshot = z.strictObject({
  schema: z.literal('static-1'),
  coverage: z.literal('partial'),
  attribution: z.array(z.string().min(1).max(300)).min(1),
  manifest,
})
