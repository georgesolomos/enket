import { z } from 'zod'

// Refetch unchanged details on a later collection without forcing a collection schedule.
const ageLimit = 7 * 86400000
const instant = z.iso.datetime({ offset: true })

/** Age in milliseconds at the decision instant. A future, missing or invalid capture
 * has no usable age. A failed attempt never renews the last observation. */
export function sourceAge(observedAt: string | null, at: number, failed = false) {
  const elapsed =
    observedAt && instant.safeParse(observedAt).success ? at - Date.parse(observedAt) : NaN
  const ageMs = Number.isFinite(elapsed) && elapsed >= 0 ? elapsed : null
  return { observedAt, ageMs, failed, stale: failed || ageMs === null }
}

/** A cached detail may need another fetch during collection. This never limits comparisons. */
export function cacheAge(observedAt: string | null, at: number, failed = false) {
  const age = sourceAge(observedAt, at, failed)
  return { ...age, stale: age.stale || (age.ageMs !== null && age.ageMs >= ageLimit) }
}
