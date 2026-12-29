import { z } from 'zod'
import { sourceAge } from '../freshness.ts'
import { instant, observedRetailer, type Catalogue } from './terms.ts'
import { digest } from './regional-review.ts'

export const observation = z.strictObject({ observedAt: instant, failed: z.boolean() })
export type Observations = Record<string, z.infer<typeof observation>>
export const creditReview = z
  .strictObject({
    key: digest,
    from: instant,
    until: instant,
    fallback: observedRetailer,
  })
  .refine((r) => Date.parse(r.from) < Date.parse(r.until))
export type CreditReview = z.infer<typeof creditReview>

/** Require a distinct source time per exact key, even for offers no longer active.
 * A file-wide observation is the latest possible capture, never a renewal. */
export function validateObservations(
  sources: Observations,
  rows: { key: string; lastUpdated?: string }[],
  latest: string,
) {
  if (Object.keys(sources).length !== rows.length) throw Error('Source count mismatch')
  for (const { key, lastUpdated } of rows) {
    const source = Object.hasOwn(sources, key) ? sources[key] : undefined
    if (!source) throw Error('Missing source observation')
    const observed = Date.parse(source.observedAt)
    if (observed > Date.parse(latest) || (lastUpdated && observed < Date.parse(lastUpdated)))
      throw Error('Invalid source chronology')
  }
}

/** Age the exact captures at every offline edit, separately from the build deadline. */
export function sourceAges(sources: Observations, at: number) {
  return Object.fromEntries(
    Object.entries(sources).map(([key, source]) => [
      key,
      sourceAge(source.observedAt, at, source.failed),
    ]),
  )
}

/** Match each corrected price with one exact, bounded review and its uncorrected
 * source projection. Re-evaluate the price before filters, costs and suggestions. */
export function creditResolver(pilot: Catalogue, reviews: CreditReview[]) {
  const byKey = new Map(reviews.map((r) => [r.key, r]))
  if (byKey.size !== reviews.length) throw Error('Credit review mismatch')
  const targets = new Set<string>()
  for (const v of pilot.versions) {
    if (v.retailer.basis === 'corrected' && !byKey.has(v.key)) throw Error('Credit review mismatch')
    // A changed eligibility condition can hold a corrected amount. When authority
    // ends we still reassess the originally listed rate and its own dates.
    if (
      v.family === 'free4' &&
      (v.retailer.basis === 'corrected' || v.retailer.basis === 'unresolved')
    )
      targets.add(v.key)
  }
  if (reviews.some((r) => !targets.has(r.key))) throw Error('Credit review mismatch')
  return (at: number) => {
    const copy = structuredClone(pilot)
    for (const version of copy.versions) {
      const review = byKey.get(version.key)
      if (review && (at < Date.parse(review.from) || at >= Date.parse(review.until)))
        version.retailer = structuredClone(review.fallback)
    }
    return copy
  }
}
