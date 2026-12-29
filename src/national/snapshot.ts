import { z } from 'zod'
import { staticSession } from '../static.ts'
export { pointer } from '../static.ts'
import { manifest, resolveRegion } from './regions.ts'
import { request } from './request.ts'
import { openRegion } from './compare.ts'
export const snapshot = z.strictObject({
  schema: z.literal('static-1'),
  coverage: z.literal('partial'),
  attribution: z.array(z.string().min(1).max(300)).min(1),
  manifest,
})

/** Start a local session. Only refresh contacts the static origin. */
export const createStaticCatalogue = staticSession(snapshot, resolveRegion, openRegion, request)
