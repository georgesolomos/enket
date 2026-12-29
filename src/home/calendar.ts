import { decisionDate as localDate, localWindow as timer } from '../calendar.ts'
export const zone = 'Australia/Adelaide'

/** Preserve the original pilot's default zone for historical callers. */
export function decisionDate(at: number, siteZone: string = zone) {
  return localDate(at, siteZone)
}

/** Historical timer compatibility. National callers always supply the site zone. */
export function localWindow(
  revision: Parameters<typeof timer>[0],
  date: string,
  window: Parameters<typeof timer>[2],
  siteZone: string = zone,
) {
  return timer(revision, date, window, siteZone)
}
