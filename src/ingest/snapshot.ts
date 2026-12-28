import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import {
  page,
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

type Ref = RequestSpec & { sha256: string; fetchedAt: string }
type Entry = { id: string; listingHash: string; detail: Ref }
type Retailer = {
  selectionVersion?: 1 | 2
  lastSuccess: string | null
  error: string | null
  pages: Ref[]
  plans: Entry[]
  deferred: string[]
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

async function listings(endpoint: string, fetchPage: (spec: RequestSpec) => Promise<Buffer>) {
  const rows = new Map<string, Listing>()
  let total = 0,
    pages = 1
  for (let n = 1; n <= pages; n++) {
    const result = page.parse(JSON.parse((await fetchPage(listRequest(endpoint, n))).toString()))
    const { totalRecords, totalPages } = result.meta
    if (n === 1) {
      total = totalRecords
      pages = totalPages
      if ((total > 0 && (!pages || pages > total)) || (!total && pages > 1))
        throw Error('Invalid page count')
    }
    if (totalRecords !== total || totalPages !== pages) throw Error('Pagination changed')
    for (const p of result.data.plans) {
      if (rows.has(p.planId)) throw Error('Duplicate plan ' + p.planId)
      rows.set(p.planId, p)
    }
  }
  if (rows.size !== total) throw Error('Incomplete listing')
  return [...rows.values()].filter(
    (p) => p.customerType === 'RESIDENTIAL' && p.fuelType === 'ELECTRICITY',
  )
}
const fingerprint = (p: Listing) => hash(canonical(p))

/**
 * Collect complete listings before treating missing IDs as withdrawals. Reuse unchanged
 * details for up to seven days unless forced. A failed retailer keeps its previous
 * evidence and records the error so callers can flag stale results.
 */
export function refresh(options: Options) {
  const { root, endpoints, reader = httpReader(), now = () => new Date(), delayMs = 250 } = options
  return exclusive(root, async () => {
    const old = load(root)
    const retailers: Snapshot['retailers'] = {}
    for (const [k, r] of Object.entries(old?.data.retailers ?? {}))
      retailers[k] = { ...r, withdrawn: [] }
    const fetchRef = async (spec: RequestSpec) => {
      if (delayMs) await wait(delayMs)
      const raw = await reader(spec)
      return { raw, ref: { ...spec, sha256: put(root, raw), fetchedAt: now().toISOString() } }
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
      const pages: Ref[] = []
      try {
        const list = await listings(endpoint, async (spec) => {
          const { raw, ref } = await fetchRef(spec)
          pages.push(ref)
          return raw
        })
        const known = new Map(previous.plans.map((p) => [p.id, p]))
        const queue = list.filter((p) => !deferred(endpoint, p, 2))
        const plans: Entry[] = []
        const worker = async () => {
          try {
            while (queue.length) {
              const p = queue.shift()!
              const cached = known.get(p.planId)
              const listingHash = fingerprint(p)
              if (
                !options.force &&
                cached?.listingHash === listingHash &&
                now().getTime() - Date.parse(cached.detail.fetchedAt) < 7 * 86400000
              ) {
                parseDetail(read(root, cached.detail.sha256), p)
                plans.push(cached)
              } else {
                const { raw, ref } = await fetchRef(detailRequest(endpoint, p.planId))
                parseDetail(raw, p)
                plans.push({ id: p.planId, listingHash, detail: ref })
              }
            }
          } catch (error) {
            queue.length = 0
            throw error
          }
        }
        // Let in-flight writes finish before releasing the archive lock on failure.
        const jobs = await Promise.allSettled([worker(), worker(), worker()])
        for (const job of jobs) if (job.status === 'rejected') throw job.reason
        const active = new Set(list.map((p) => p.planId))
        retailers[endpoint] = {
          selectionVersion: 2,
          lastSuccess: now().toISOString(),
          error: null,
          pages,
          plans: plans.sort((a, b) => a.id.localeCompare(b.id)),
          deferred: list.filter((p) => deferred(endpoint, p, 2)).map((p) => p.planId),
          withdrawn: [...known.keys(), ...previous.deferred].filter((id) => !active.has(id)),
        }
      } catch (e) {
        retailers[endpoint] = { ...previous, error: String(e).slice(0, 600), withdrawn: [] }
      }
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
    if (!r.lastSuccess) continue
    let n = 0
    const list = await listings(endpoint, (spec) => {
      const ref = r.pages[n++]
      if (!ref || ref.url !== spec.url || ref.version !== spec.version)
        throw Error('Mismatched page')
      return Promise.resolve(read(root, ref.sha256))
    })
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
      parseDetail(read(root, entry.detail.sha256), p)
      expected.delete(entry.id)
      count++
    }
    if (
      n !== r.pages.length ||
      canonical(
        [...expected.values()]
          .filter((p) => deferred(endpoint, p, r.selectionVersion ?? 1))
          .map((p) => p.planId),
      ) !== canonical(r.deferred) ||
      expected.size !== r.deferred.length
    )
      throw Error('Missing entries')
  }
  return { snapshot: snapshot.id, verified: count }
}
