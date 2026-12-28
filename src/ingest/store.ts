import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'

/** Identify exact bytes by their SHA-256 digest. Strings use UTF-8. */
export const hash = (value: Buffer | string) => createHash('sha256').update(value).digest('hex')
/** Stable object key order for catalogue identity. Keep array order and JSON encoding. */
export const canonical = (value: unknown) =>
  JSON.stringify(value, (_, item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item
    const entries = Object.entries(item)
    entries.sort(([left], [right]) => {
      if (left === right) return 0
      return left < right ? -1 : 1
    })
    return Object.fromEntries(entries)
  })

/** Rename a completed sibling file so readers cannot see partially written JSON. */
export function atomic(path: string, value: unknown) {
  mkdirSync(dirname(path), { recursive: true })
  const temp = path + '.' + randomUUID()
  writeFileSync(temp, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
  renameSync(temp, path)
}

/**
 * Store the original bytes under their digest. Verify an existing object before reusing it
 * so a damaged archive cannot silently pass as a cache hit.
 */
export function put(root: string, raw: Buffer) {
  const digest = hash(raw)
  const path = join(root, 'objects', digest)
  if (!existsSync(path)) {
    mkdirSync(dirname(path), { recursive: true })
    const temp = path + '.' + randomUUID()
    writeFileSync(temp, raw, { flag: 'wx' })
    renameSync(temp, path)
  } else read(root, digest)
  return digest
}

/**
 * Return archived bytes only after verifying the requested digest. Reject invalid
 * references before using them as filenames.
 */
export function read(root: string, digest: string) {
  if (!/^[a-f0-9]{64}$/.test(digest)) throw Error('Invalid object reference')
  const raw = readFileSync(join(root, 'objects', digest))
  if (hash(raw) !== digest) throw Error('Corrupt object ' + digest)
  return raw
}

/**
 * Hold the archive’s writer lock until the operation settles. Fail immediately if another
 * writer holds it so updates cannot overwrite one another.
 */
export async function exclusive<T>(root: string, fn: () => Promise<T>) {
  mkdirSync(root, { recursive: true })
  const dir = join(root, 'writer.lock')
  mkdirSync(dir)
  try {
    return await fn()
  } finally {
    rmdirSync(dir)
  }
}
