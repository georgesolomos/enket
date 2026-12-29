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
type ResponseInfo = {
  status: number
  version: string | null
  contentType: string | null
  date: string | null
  etag: string | null
  lastModified: string | null
  retryAfter: string | null
}
export type Attempt = ResponseInfo | { status: null }
export type Reader = (spec: RequestSpec, report?: (attempt: Attempt) => void) => Promise<Buffer>

// Keep only useful response headers. Never copy cookies or credentials into the manifest.
function metadata({ status, headers }: Response): ResponseInfo {
  return {
    status,
    version: headers.get('x-v'),
    contentType: headers.get('content-type'),
    date: headers.get('date'),
    etag: headers.get('etag'),
    lastModified: headers.get('last-modified'),
    retryAfter: headers.get('retry-after'),
  }
}

async function attempt(
  send: typeof fetch,
  { url, version }: RequestSpec,
  report?: (info: Attempt) => void,
) {
  let response: Response | undefined
  try {
    response = await send(url, {
      headers: { 'x-v': String(version) },
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    })
    report?.(metadata(response))
    const actual = response.headers.get('x-v')
    if (response.status === 200 && (actual === null || actual === String(version)))
      return { raw: Buffer.from(await response.arrayBuffer()) }
    await response.body?.cancel()
    if (response.status === 200) throw Error('Unexpected API version ' + actual)
    const { status } = response
    const error = Error('HTTP ' + status + ' ' + url)
    if (status !== 429 && status !== 408 && status < 500) throw error
    return { error, header: response.headers.get('retry-after') }
  } catch (error) {
    if (!response) report?.({ status: null })
    if (!(error instanceof TypeError || (error instanceof Error && error.name === 'TimeoutError')))
      throw error
    return { error, header: null }
  }
}

function backoff(header: string | null, tries: number) {
  const minimum = 1000 * 2 ** tries
  if (!header) return minimum
  const requested = /^\d+$/.test(header) ? Number(header) * 1000 : Date.parse(header) - Date.now()
  return Math.max(minimum, requested)
}

/**
 * Return complete response bytes. Transport, timeout, 408, 429 and server failures
 * share three attempts and one minute of total waiting per logical request.
 */
export function httpReader(
  send: typeof fetch = fetch,
  pause: (ms: number) => Promise<unknown> = wait,
): Reader {
  return async (spec, report) => {
    let remaining = 60000
    for (let tries = 0; ; tries++) {
      const result = await attempt(send, spec, report)
      if (result.raw) return result.raw
      if (tries === 2) throw result.error
      const delay = backoff(result.header, tries)
      if (!Number.isFinite(delay) || delay > remaining)
        throw Error('Retry deferred: ' + result.header)
      remaining -= delay
      await pause(delay)
    }
  }
}

/** Use the retailer directory endpoint as the path segment for both lists and details. */
export const base = (endpoint: string) =>
  'https://cdr.energymadeeasy.gov.au/' + endpoint + '/cds-au/v1/energy/plans'

/**
 * Request one page of electricity plans, starting at page 1. The collector filters
 * residential offers after validating the full listing.
 */
export const listRequest = (endpoint: string, n: number, size: 950 | 1000 = 1000): RequestSpec => ({
  url: base(endpoint) + '?fuelType=ELECTRICITY&page-size=' + size + '&page=' + n,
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
  const d = detail.parse(decodeResponse(raw)['data'])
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

/** Decode retailer JSON without silently replacing invalid UTF-8 in terms or identifiers. */
export function decodeResponse(raw: Buffer): Record<string, unknown> {
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw))
}

const rates = z.object({ rates: z.array(z.looseObject({})).min(1) })
const bands = z.array(rates).min(1)

/** Check the declared import blocks before replacing a good capture. Leave pricing
 * and eligibility to interpretation, including absent prices and units. */
export function checkBlocks(raw: Buffer, listing: Listing) {
  const { electricityContract } = parseDetail(raw, listing)
  for (const period of electricityContract.tariffPeriod) {
    const kind = period.rateBlockUType
    const block = period[kind]
    if (kind === 'singleRate' && rates.safeParse(block).success) continue
    if (kind === 'timeOfUseRates' && bands.safeParse(block).success) continue
    throw Error('Invalid or unsupported import block ' + kind)
  }
}
