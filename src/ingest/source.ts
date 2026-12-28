import { z } from 'zod'
import { setTimeout as wait } from 'node:timers/promises'

const text = z.string().trim().min(1)
const listing = z.looseObject({
  planId: z.string().min(1),
  brand: text,
  displayName: text,
  fuelType: text,
  customerType: text,
  lastUpdated: z.iso.datetime({ offset: true }),
})
export type Listing = z.infer<typeof listing>
export const page = z.object({
  data: z.object({ plans: z.array(listing) }),
  meta: z.object({ totalRecords: z.int().nonnegative(), totalPages: z.int().nonnegative() }),
})
export const detail = listing.extend({
  electricityContract: z.looseObject({
    tariffPeriod: z.array(z.looseObject({ rateBlockUType: text })).min(1),
  }),
})
export type Detail = z.infer<typeof detail>
export type RequestSpec = { url: string; version: 1 | 3 }
export type Reader = (spec: RequestSpec) => Promise<Buffer>

/**
 * Fetch the requested API version as bytes so the archive can reproduce the response.
 * Retry HTTP 429 and server errors at most twice. Defer longer waits by throwing when
 * Retry-After exceeds a minute.
 */
export function httpReader(
  send: typeof fetch = fetch,
  pause: (ms: number) => Promise<unknown> = wait,
): Reader {
  return async ({ url, version }) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await send(url, {
        headers: { 'x-v': String(version) },
        redirect: 'error',
        signal: AbortSignal.timeout(20000),
      })
      if (response.ok) {
        const actual = response.headers.get('x-v')
        if (actual && actual !== String(version)) throw Error('Unexpected API version ' + actual)
        return Buffer.from(await response.arrayBuffer())
      }
      await response.body?.cancel()
      if (attempt === 2 || (response.status !== 429 && response.status < 500))
        throw Error('HTTP ' + response.status + ' ' + url)
      const header = response.headers.get('retry-after')
      let retry = 0
      if (header)
        retry = /^\d+$/.test(header) ? Number(header) * 1000 : Date.parse(header) - Date.now()
      if (retry > 60000) throw Error('Retry deferred until ' + header)
      await pause(Math.max(1000 * 2 ** attempt, retry || 0))
    }
    throw Error('Retries exhausted')
  }
}

/** Use the retailer directory endpoint as the path segment for both lists and details. */
export const base = (endpoint: string) =>
  'https://cdr.energymadeeasy.gov.au/' + endpoint + '/cds-au/v1/energy/plans'

/**
 * Request one page of electricity plans, starting at page 1. The collector filters
 * residential offers after validating the full listing.
 */
export const listRequest = (endpoint: string, n: number): RequestSpec => ({
  url: base(endpoint) + '?fuelType=ELECTRICITY&page-size=1000&page=' + n,
  version: 1,
})
/** Encode the full plan ID as one path segment so retailer suffixes survive the v3 lookup. */
export const detailRequest = (endpoint: string, id: string): RequestSpec => ({
  url: base(endpoint) + '/' + encodeURIComponent(id),
  version: 3,
})

/**
 * Keep the original detail fields for review. Reject a mismatch on any of the six listing
 * identity fields before the detail can be associated with that listing.
 */
export function parseDetail(raw: Buffer, p: Listing) {
  const d = detail.parse(JSON.parse(raw.toString()).data)
  for (const k of [
    'planId',
    'brand',
    'displayName',
    'lastUpdated',
    'customerType',
    'fuelType',
  ] as const)
    if (d[k] !== p[k]) throw Error('Detail mismatch ' + p.planId + ' ' + k)
  return d
}

/**
 * Use the snapshot’s original selection policy for replay. The first policy also skipped
 * some mixed offers. The second keeps offers explicitly labelled with export estimates or
 * wholesale export prices, except for Amber.
 */
export const deferred = (endpoint: string, p: Listing, policy: 1 | 2) => {
  if (endpoint === 'amber') return true
  if (policy === 1)
    return /wholesale|wholesave|spot price|variable prices.*estimate/i.test(p.displayName)
  if (/wholesale export|export (?:estimate|spot price)/i.test(p.displayName)) return false
  return /wholesale|wholesave|spot price/i.test(p.displayName)
}
