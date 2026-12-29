import { createHash, randomUUID } from 'node:crypto'
import { hostname } from 'node:os'
import {
  closeSync,
  existsSync,
  fstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  renameSync,
  rmdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join, dirname } from 'node:path'

/** Identify exact bytes by their SHA-256 digest. Strings use UTF-8. */
export const hash = (value: Buffer | string) => createHash('sha256').update(value).digest('hex')
export { canonical } from '../canonical.ts'

function replace(path: string, bytes: Buffer | string) {
  mkdirSync(dirname(path), { recursive: true })
  const temp = path + '.' + randomUUID()
  try {
    writeFileSync(temp, bytes, { flag: 'wx', mode: 0o600, flush: true })
    renameSync(temp, path)
  } finally {
    if (existsSync(temp)) unlinkSync(temp)
  }
}

/** Rename a completed sibling file so readers cannot see partially written JSON. */
export function atomic(path: string, value: unknown) {
  replace(path, JSON.stringify(value, null, 2) + '\n')
}

const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })

/** Reject malformed UTF-8 before JSON parsing. Keep any BOM visible to the parser. */
export function decodeText(bytes: Buffer) {
  return decoder.decode(bytes)
}

/** Read a static file within its byte budget, even if replaced or extended during the read. */
export function readBounded(path: string, maxBytes: number) {
  const fd = openSync(path, 'r')
  try {
    const { size } = fstatSync(fd)
    if (size > maxBytes) throw Error('Static file too large')
    // One extra byte detects growth without an unbounded read after the size check.
    const bytes = Buffer.alloc(size + 1)
    let offset = 0
    while (offset <= size) {
      const count = readSync(fd, bytes, offset, bytes.length - offset, null)
      if (!count) break
      offset += count
    }
    if (offset !== size) throw Error('Static file changed during read')
    return bytes.subarray(0, size)
  } finally {
    closeSync(fd)
  }
}

/**
 * Store the original bytes under their digest. Verify an existing object before reusing it
 * so a damaged archive cannot silently pass as a cache hit. Apply any static
 * byte limit to both new objects and existing copies.
 */
export function put(root: string, raw: Buffer, maxBytes?: number) {
  if (maxBytes !== undefined && raw.length > maxBytes) throw Error('Static file too large')
  const digest = hash(raw)
  const path = join(root, 'objects', digest)
  if (!existsSync(path)) replace(path, raw)
  else read(root, digest, maxBytes)
  return digest
}

/**
 * Return archived bytes only after verifying the requested digest. Reject invalid
 * references before using them as filenames. Supply the reader's byte limit
 * for static objects. Private archival inputs have no static delivery limit.
 */
export function read(root: string, digest: string, maxBytes?: number) {
  if (typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest))
    throw Error('Invalid object reference')
  const path = join(root, 'objects', digest)
  const raw = maxBytes === undefined ? readFileSync(path) : readBounded(path, maxBytes)
  if (hash(raw) !== digest) throw Error('Corrupt object ' + digest)
  return raw
}

/** Hold a local writer lock through settlement. Never infer death from elapsed time. */
export async function exclusive<T>(root: string, fn: () => Promise<T>) {
  mkdirSync(root, { recursive: true })
  const dir = join(root, 'writer.lock')
  const owner = join(dir, randomUUID())
  mkdirSync(dir, { mode: 0o700 })
  function release() {
    // Only remove our unique marker. A replacement lock belongs to another writer.
    unlinkSync(owner)
    rmdirSync(dir)
  }
  let result: T
  try {
    writeFileSync(owner, JSON.stringify({ host: hostname(), pid: process.pid }), {
      flag: 'wx',
      mode: 0o600,
    })
    result = await fn()
  } catch (error) {
    try {
      release()
    } catch {
      // Preserve the writer's original failure if the lock was lost or replaced.
    }
    throw error
  }
  release()
  return result
}

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/

/** Remove only a dead local writer's unique marker. Unknown and foreign locks require inspection. */
export function recoverWriter(root: string) {
  const dir = join(root, 'writer.lock')
  const files = readdirSync(dir)
  const [token] = files
  if (!token || files.length !== 1 || !uuid.test(token)) throw Error('Unknown writer lock')
  const path = join(dir, token)
  const { host, pid } = JSON.parse(readFileSync(path, 'utf8'))
  if (host !== hostname() || !Number.isSafeInteger(pid) || pid <= 0)
    throw Error('Unknown writer owner')
  try {
    process.kill(pid, 0)
    throw Error('Writer still running')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error
  }
  // A racing recovery cannot unlink a subsequent writer's different token.
  unlinkSync(path)
  rmdirSync(dir)
  return { recovered: pid }
}

/**
 * Inventory retained objects and abandoned staging files. Only remove known temporary
 * names at least seven days old on explicit request. Even unlinked digests may be
 * private citations or receipts kept by a reviewer.
 */
export function retention(root: string, options: { clean?: boolean } = {}) {
  return exclusive(root, async () => {
    const report = { objects: 0, bytes: 0, abandoned: 0, removed: 0 }
    const cutoff = Date.now() - 7 * 86400000
    for (const subdir of [
      '',
      'objects',
      'approved',
      'site/v1',
      'site/v1/objects',
      'receipts/objects',
      'reports/objects',
    ]) {
      const dir = join(root, subdir)
      if (!existsSync(dir)) continue
      for (const file of readdirSync(dir, { withFileTypes: true })) {
        if (!file.isFile()) continue
        const path = join(dir, file.name)
        if (subdir.endsWith('objects') && /^[a-f0-9]{64}$/.test(file.name)) {
          report.objects++
          report.bytes += statSync(path).size
          continue
        }
        if (!staging(subdir, file.name) || statSync(path).mtimeMs > cutoff) continue
        report.abandoned++
        const inventoryOnly = subdir.includes('/') || file.name.startsWith('diagnostic.json.')
        if (options.clean && !inventoryOnly) {
          unlinkSync(path)
          report.removed++
        }
      }
    }
    return report
  })
}

function staging(dir: string, name: string) {
  const dot = name.lastIndexOf('.')
  if (!uuid.test(name.slice(dot + 1))) return false
  const target = name.slice(0, dot)
  if (dir.endsWith('objects')) return /^[a-f0-9]{64}$/.test(target)
  if (dir === 'approved') return /^[a-f0-9]{64}\.json$/.test(target)
  if (dir === 'site/v1') return target === 'latest.json'
  return ['latest.json', 'decisions.json', 'diagnostic.json'].includes(target)
}
