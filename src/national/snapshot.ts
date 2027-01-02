import { z } from 'zod'
import { staticSession } from '../static.ts'
export { pointer } from '../static.ts'
import { manifest, resolveRegion } from './regions.ts'
import { request } from './request.ts'
import { openRegion } from './compare.ts'
export const snapshot = z.strictObject({
  schema: z.literal('static-1'),
  // Preserve the original hashed bytes of private review editions. New
  // writers omit this annotation. Only verified manifest counts reach the UI.
  coverage: z.literal('partial').optional(),
  attribution: z.array(z.string().min(1).max(300)).min(1),
  manifest,
})

/** Start a local session. Only refresh contacts the static origin. */
export const createStaticCatalogue = staticSession(snapshot, resolveRegion, openRegion, request)

/** Worker session. Validate the network on refresh, then derive the
 * requested local keys offline before each synchronous comparison. */
export const createWorkerCatalogue = staticSession(
  snapshot,
  resolveRegion,
  (source, raw) => openRegion(source, raw, true),
  request,
)
