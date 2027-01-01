import { sourceAge, cacheAge } from '../freshness.ts'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import {
  page,
  checkBlocks,
  decodeResponse,
  type Attempt,
  parseDetail,
  deferred,
  listRequest,
  detailRequest,
  httpReader,
  type RequestSpec,
  type Listing,
  type Reader,
} from './source.ts'
import { atomic, canonical, exclusive, hash, put, read } from './store.ts'

type Observation = RequestSpec & { fetchedAt: string; attempts?: Attempt[] }
type Ref = Observation & { sha256: string }
type Entry = { id: string; listingHash: string; detail: Ref }
type Retailer = {
  rejected?: (Observation & { sha256: string | null })[]
  collection?: { version: 2; pageSize: 950 | 1000 }
  selectionVersion?: 1 | 2
  lastSuccess: string | null
  error: string | null
  pages: Ref[]
  plans: Entry[]
  deferred: string[]
  lastChanges?: { confirmedAt: string; withdrawn: string[]; reclassified: string[] }
  reclassified?: string[]
  withdrawn: string[]
}
export type Snapshot = {
  format: 'enket.snapshot'
  version: 1
  createdAt: string
  parent: string | null
  retailers: Record<string, Retailer>
}
type Options = {
  root: string
  endpoints: string[]
  reader?: Reader
  now?: () => Date
  delayMs?: number
  force?: boolean
  pageSize?: 950 | 1000
}

/**
 * Read a specific snapshot or follow the latest pointer. A missing pointer on first use
 * returns null. Reading the manifest alone does not verify its referenced captures.
 */
export function load(root: string, id?: string) {
  const pointer = join(root, 'latest.json')
  if (!id && !existsSync(pointer)) return null
  const digest: string = id ?? JSON.parse(readFileSync(pointer, 'utf8')).snapshot
  const data: Snapshot = JSON.parse(read(root, digest).toString())
  if (data.format !== 'enket.snapshot' || data.version !== 1) throw Error('Unsupported snapshot')
  return { id: digest, data }
}

// An unknown class must not filter a previous residential plan out as withdrawn.
function electricityListing(p: Listing) {
  return (
    p.planId.trim() !== '' &&
    p.planId.trim() === p.planId &&
    p.fuelType === 'ELECTRICITY' &&
    ['RESIDENTIAL', 'BUSINESS'].includes(p.customerType)
  )
}

// Fail a runaway listing before it can imply a withdrawal. An empty
// retailer may report zero pages or one empty page.
const maxListingPages = 16

function checkPage({ data, meta }: ReturnType<typeof page.parse>, size?: number) {
  const { totalRecords: total, totalPages: pages } = meta
  if (pages > maxListingPages) throw Error('Listing page limit exceeded')
  const validCount = total ? pages >= 1 && pages <= total : pages <= 1
  if (!validCount) throw Error('Invalid page count')
  if (size && (data.plans.length > size || total > pages * size)) throw Error('Invalid page size')
  if (total && !data.plans.length) throw Error('Incomplete listing')
}

async function listings(
  endpoint: string,
  fetchPage: (spec: RequestSpec) => Promise<Buffer>,
  collection?: Retailer['collection'],
) {
  const rows = new Map<string, Listing>()
  let total = 0
  let pages = 1
  for (let n = 1; n <= pages; n++) {
    const result = page.parse(
      decodeResponse(await fetchPage(listRequest(endpoint, n, collection?.pageSize))),
    )
    checkPage(result, collection?.pageSize)
    if (n > 1 && (result.meta.totalRecords !== total || result.meta.totalPages !== pages))
      throw Error('Pagination changed')
    total = result.meta.totalRecords
    pages = result.meta.totalPages
    for (const p of result.data.plans) {
      if (collection && !electricityListing(p)) throw Error('Invalid electricity listing')
      if (rows.has(p.planId)) throw Error('Duplicate plan ' + p.planId)
      rows.set(p.planId, p)
    }
  }
  if (rows.size !== total) throw Error('Incomplete listing')
  const residential = [...rows.values()].filter(
    (p) => p.customerType === 'RESIDENTIAL' && p.fuelType === 'ELECTRICITY',
  )
  return { rows, residential }
}
/** Read one complete electricity listing without applying the archive's detail selection.
 * Reject incomplete pagination and duplicate opaque IDs before inferring any absences. */
export async function electricityPlans(endpoint: string, read: Reader, pageSize: 950 | 1000) {
  return (await listings(endpoint, read, { version: 2, pageSize })).residential
}

const fingerprint = (p: Listing) => hash(canonical(p))

type FetchRef = (spec: RequestSpec) => Promise<{ raw: Buffer; ref: Ref }>
type Clock = () => Date

async function details(
  root: string,
  endpoint: string,
  known: Map<string, Entry>,
  queue: Listing[],
  fetchRef: FetchRef,
  now: Clock,
  force = false,
) {
  const plans: Entry[] = []
  const worker = async () => {
    try {
      while (queue.length) {
        const p = queue.shift()!
        const cached = known.get(p.planId)
        const listingHash = fingerprint(p)
        if (!force && cached?.listingHash === listingHash) {
          if (!cacheAge(cached.detail.fetchedAt, now().getTime()).stale) {
            checkBlocks(read(root, cached.detail.sha256), p)
            plans.push(cached)
            continue
          }
        }
        const { raw, ref } = await fetchRef(detailRequest(endpoint, p.planId))
        checkBlocks(raw, p)
        plans.push({ id: p.planId, listingHash, detail: ref })
      }
    } catch (error) {
      queue.length = 0
      throw error
    }
  }
  // Let in-flight writes finish before releasing the archive lock on failure.
  const jobs = await Promise.allSettled([worker(), worker(), worker()])
  for (const job of jobs) if (job.status === 'rejected') throw job.reason
  return plans.sort((a, b) => {
    if (a.id === b.id) return 0
    return a.id < b.id ? -1 : 1
  })
}

// Space requests by default. A failure keeps a bounded diagnostic and
// the attempted captures, never a partial replacement of the old plans.
const requestDelayMs = 250
const maxErrorCharacters = 600

async function collect(options: Options, endpoint: string, previous: Retailer): Promise<Retailer> {
  const {
    root,
    reader = httpReader(),
    now = () => new Date(),
    delayMs = requestDelayMs,
    pageSize = 1000,
  } = options

  const rejected: NonNullable<Retailer['rejected']> = []
  const fetchRef: FetchRef = async (spec) => {
    if (delayMs) await wait(delayMs)
    const attempts: Attempt[] = []
    try {
      const raw = await reader(spec, (info) => attempts.push(info))
      const ref = { ...spec, attempts, sha256: put(root, raw), fetchedAt: now().toISOString() }
      rejected.push(ref)
      return { raw, ref }
    } catch (error) {
      rejected.push({ ...spec, attempts, sha256: null, fetchedAt: now().toISOString() })
      throw error
    }
  }

  try {
    const collection = { version: 2, pageSize } as const
    const pages: Ref[] = []
    const { rows, residential: list } = await listings(
      endpoint,
      async (spec) => {
        const { raw, ref } = await fetchRef(spec)
        pages.push(ref)
        return raw
      },
      collection,
    )

    const known = new Map(previous.plans.map((p) => [p.id, p]))
    const queue = list.filter((p) => !deferred(endpoint, p, 2))
    const plans = await details(root, endpoint, known, queue, fetchRef, now, options.force)

    // The full listing, including business plans, is the evidence for disappearance.
    const prior = [...known.keys(), ...previous.deferred]
    const lastSuccess = now().toISOString()
    const withdrawn = prior.filter((id) => !rows.has(id))
    const reclassified = prior.filter((id) => rows.get(id)?.customerType === 'BUSINESS')
    return {
      selectionVersion: 2,
      collection,
      lastSuccess,
      error: null,
      pages,
      plans,
      deferred: list.filter((p) => deferred(endpoint, p, 2)).map((p) => p.planId),
      withdrawn,
      reclassified,
      ...((withdrawn.length || reclassified.length) && {
        lastChanges: { confirmedAt: lastSuccess, withdrawn, reclassified },
      }),
    }
  } catch (e) {
    return {
      ...previous,
      error: String(e).slice(0, maxErrorCharacters),
      withdrawn: [],
      reclassified: [],
      rejected,
    }
  }
}

/**
 * Collect complete listings before treating missing IDs as withdrawals. Reuse unchanged
 * details for up to seven days unless forced. Failed runs keep their attempted captures
 * separate from the last successful evidence. Only new deltas appear in withdrawn
 * and reclassified. lastChanges belongs to the last successful listing until replaced.
 */
export function refresh(options: Options) {
  const { root, endpoints, now = () => new Date() } = options
  return exclusive(root, async () => {
    const old = load(root)
    const retailers: Snapshot['retailers'] = Object.create(null)
    for (const [k, r] of Object.entries(old?.data.retailers ?? {})) {
      // Keep the last complete listing's changes separately from this run's deltas,
      // including when upgrading an earlier v1 manifest.
      const { lastSuccess, withdrawn, reclassified = [] } = r
      const prior = { ...r, withdrawn: [], reclassified: [] }
      if (lastSuccess && (withdrawn.length || reclassified.length))
        prior.lastChanges = { confirmedAt: lastSuccess, withdrawn, reclassified }
      retailers[k] = prior
    }
    if (!endpoints.length) throw Error('Specify retailers')
    for (const endpoint of new Set(endpoints)) {
      if (!/^[a-z0-9][a-z0-9-]*$/.test(endpoint)) throw Error('Invalid endpoint')
      const previous = retailers[endpoint] ?? {
        lastSuccess: null,
        pages: [],
        plans: [],
        deferred: [],
        withdrawn: [],
        error: null,
      }
      retailers[endpoint] = await collect(options, endpoint, previous)
    }
    const data: Snapshot = {
      format: 'enket.snapshot',
      version: 1,
      createdAt: now().toISOString(),
      parent: old?.id ?? null,
      retailers,
    }
    const id = put(root, Buffer.from(canonical(data)))
    atomic(join(root, 'latest.json'), { snapshot: id })
    return { id, data }
  })
}

function verifyDetails(root: string, endpoint: string, r: Retailer, list: Listing[]) {
  const expected = new Map(list.map((p) => [p.planId, p]))
  for (const entry of r.plans) {
    const p = expected.get(entry.id)
    if (
      !p ||
      deferred(endpoint, p, r.selectionVersion ?? 1) ||
      fingerprint(p) !== entry.listingHash ||
      entry.detail.url !== detailRequest(endpoint, p.planId).url ||
      entry.detail.version !== 3
    )
      throw Error('Mismatched entry ' + entry.id)
    const validate = r.collection ? checkBlocks : parseDetail
    validate(read(root, entry.detail.sha256), p)
    expected.delete(entry.id)
  }
  if (
    canonical(
      [...expected.values()]
        .filter((p) => deferred(endpoint, p, r.selectionVersion ?? 1))
        .map((p) => p.planId),
    ) !== canonical(r.deferred) ||
    expected.size !== r.deferred.length
  )
    throw Error('Missing entries')
}

function verifyRemovals(retailer: Retailer, rows: Map<string, Listing>) {
  // Legacy withdrawals included moves out of residential supply. Only v2
  // collections distinguish a missing ID from a business reclassification.
  function invalid({ withdrawn, reclassified = [] }: Pick<Retailer, 'withdrawn' | 'reclassified'>) {
    if (!retailer.collection) return false
    return (
      withdrawn.some((id) => rows.has(id)) ||
      reclassified.some((id) => rows.get(id)?.customerType !== 'BUSINESS')
    )
  }
  if (invalid(retailer)) throw Error('Invalid removal')
  const prior = retailer.lastChanges
  if (prior && (prior.confirmedAt !== retailer.lastSuccess || invalid(prior)))
    throw Error('Invalid retained changes')
}

/**
 * Replay saved pages and details offline using the original selection policy. Reject
 * missing, mismatched or corrupt captures. The count covers verified details from
 * retailers with a successful collection.
 */
export async function verify(root: string, id?: string) {
  const snapshot = load(root, id)
  if (!snapshot) throw Error('No snapshot')
  let count = 0
  for (const [endpoint, r] of Object.entries(snapshot.data.retailers)) {
    for (const ref of r.rejected ?? []) if (ref.sha256 !== null) read(root, ref.sha256)
    if (!r.lastSuccess) continue
    let n = 0
    const { rows, residential: list } = await listings(
      endpoint,
      (spec) => {
        const ref = r.pages[n++]
        if (!ref || ref.url !== spec.url || ref.version !== spec.version)
          throw Error('Mismatched page')
        return Promise.resolve(read(root, ref.sha256))
      },
      r.collection,
    )
    verifyRemovals(r, rows)
    if (n !== r.pages.length) throw Error('Extra pages')
    verifyDetails(root, endpoint, r, list)
    count += r.plans.length
  }
  return { snapshot: snapshot.id, verified: count }
}

/** Show the last complete collection and flag even an omitted or empty retailer.
 * Missing or future observations and failed checks stay distinct from elapsed time. */
export function retailerStatus(r: Retailer, at: number) {
  const age = sourceAge(r.lastSuccess, at, r.error !== null)
  const staleDetails = r.plans.filter((p) => sourceAge(p.detail.fetchedAt, at).stale).length
  const stalePages = r.pages.some((p) => sourceAge(p.fetchedAt, at).stale)
  return {
    ...age,
    staleDetails,
    stalePages,
    stale: age.stale || stalePages || staleDetails > 0,
    ...(r.lastChanges && { lastChanges: r.lastChanges }),
    withdrawn: r.withdrawn,
    reclassified: r.reclassified ?? [],
  }
}
