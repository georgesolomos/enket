import type { Response } from '../../src/national/worker.ts'

type Source = NonNullable<Response['result']>['sources'][string]

/** Present elapsed milliseconds in completed days and hours at the comparison instant. */
export function catalogueAge(ageMs: number | null) {
  if (ageMs === null) return 'Age unknown'
  const total = Math.floor(ageMs / 3600000)
  if (!total) return 'Less than an hour old'
  const days = Math.floor(total / 24)
  const hours = total % 24
  const parts = []
  if (days) parts.push(days + (days === 1 ? ' day' : ' days'))
  if (hours) parts.push(hours + (hours === 1 ? ' hour' : ' hours'))
  return parts.join(' and ') + ' old'
}

/** A failed check leaves the previous observation's age intact. */
export function sourceStatus(source: Pick<Source, 'ageMs' | 'stale' | 'failed'> | undefined) {
  const age = catalogueAge(source?.ageMs ?? null)
  if (source?.failed) return age + ' · Last check failed'
  return source?.stale ? age + ' · Review needed' : age
}

const utcDate = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** Keep edition timestamps visibly separate from the local hours on plan timers. */
export function catalogueTime(instant: string) {
  const date = new Date(instant)
  return utcDate.format(date) + ', ' + date.toISOString().slice(11, 16) + ' UTC'
}
