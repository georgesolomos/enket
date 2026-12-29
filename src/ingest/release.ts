import { createPublicKey, verify } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { objectLimit, pointer, pointerLimit } from '../static.ts'
import { atomic, canonical, decodeText, exclusive, hash, put, read, readBounded } from './store.ts'
const instant = z.iso.datetime({ offset: true })
const digest = z.string().regex(/^[0-9a-f]{64}$/)

const decision = z.strictObject({
  purpose: z.literal('enket-static-1'),
  action: z.enum(['publish', 'rollback']),
  from: pointer.nullable(),
  snapshot: digest,
  approvedAt: instant,
  until: instant,
  publicDistribution: z.literal(true),
  rights: z.record(digest, digest),
})
type Decision = z.infer<typeof decision>
type Candidate = {
  manifest: { generatedAt: string; reviewAfter: string; files: { sha256: string }[] }
}
type Policy<T extends Candidate> = {
  requireReview: (id: string) => void
  validateCandidate: (store: string, id: string) => Promise<T>
  checkTransition?: (
    site: string,
    current: string | null,
    candidate: T,
    action: Decision['action'],
  ) => Promise<void>
  checkEvidence?: (candidate: T) => void
}

function signedDecision(authority: string) {
  const key = createPublicKey(readFileSync(join(authority, 'owner.pem')))
  const bytes = readFileSync(join(authority, 'decision.json'))
  const signature = readFileSync(join(authority, 'decision.sig'))
  if (key.asymmetricKeyType !== 'ed25519' || !verify(null, bytes, key, signature))
    throw Error('Invalid release signature')
  const raw = decodeText(bytes)
  const approved = decision.parse(JSON.parse(raw))
  if (raw !== JSON.stringify(approved, null, 2) + '\n') throw Error('Ambiguous decision encoding')
  return { approved, signature: signature.toString('base64') }
}

function checkRights(authority: string, rights: Decision['rights'], outputs: string[]) {
  if (Object.keys(rights).length !== outputs.length) throw Error('Incomplete rights review')
  for (const id of outputs) {
    const evidence = rights[id]
    if (!evidence) throw Error('Uncleared output')
    const bytes = readFileSync(join(authority, 'evidence', evidence))
    if (!bytes.length || hash(bytes) !== evidence) throw Error('Rights evidence mismatch')
  }
}

function checkTime({ approvedAt, until }: Decision, { manifest }: Candidate) {
  const now = Date.now()
  const start = Date.parse(approvedAt)
  if (
    !(
      Date.parse(manifest.generatedAt) <= start &&
      start <= now &&
      now < Date.parse(until) &&
      now < Date.parse(manifest.reviewAfter)
    )
  )
    throw Error('Release outside review period')
}

function latest(site: string) {
  const file = join(site, 'latest.json')
  if (!existsSync(file)) return null
  return pointer.parse(JSON.parse(decodeText(readBounded(file, pointerLimit))))
}

function nextPointer(site: string, approved: Decision) {
  const current = latest(site)
  if (canonical(current) !== canonical(approved.from)) throw Error('Release changed since approval')
  if (approved.action === 'publish' && current?.previous === approved.snapshot)
    throw Error('Require explicit rollback')
  if (approved.action === 'rollback' && current?.previous !== approved.snapshot)
    throw Error('Not the previous release')
  return pointer.parse({
    schema: 'static-1',
    sequence: (current?.sequence ?? 0) + 1,
    snapshot: approved.snapshot,
    previous: current?.snapshot ?? null,
  })
}

/**
 * Bind release checks to one independently reviewed catalogue format.
 * Reopen immutable objects before the final rename. Rollback always uses
 * retained objects, the original dates and a fresh signed transition.
 */
export function publisher<T extends Candidate>({
  requireReview,
  validateCandidate,
  checkTransition,
  checkEvidence,
}: Policy<T>) {
  /** Recheck the local static tree's current snapshot and every referenced file. */
  async function verifyPublished(root: string) {
    const site = join(root, 'site', 'v1')
    const current = latest(site)
    if (!current) return null
    requireReview(current.snapshot)
    await validateCandidate(site, current.snapshot)
    return current
  }

  /**
   * Activate only the exact human-signed transition from the current pointer.
   * Read rights evidence from a separate operator-controlled directory. Never
   * copy it into the site. Reopen all immutable objects before the single rename.
   * Rollback uses the retained bytes and their original evidence clocks.
   */
  async function publish(root: string, authority: string, action: Decision['action'], id: string) {
    return exclusive(root, async () => {
      requireReview(id)
      const site = join(root, 'site', 'v1')
      const receipt = signedDecision(authority)
      const { approved } = receipt
      if (approved.action !== action || approved.snapshot !== id)
        throw Error('Wrong release decision')
      const next = nextPointer(site, approved)
      const source = action === 'rollback' ? site : root
      const candidate = await validateCandidate(source, id)
      const outputs = [...candidate.manifest.files.map((f) => f.sha256), id]
      checkTime(approved, candidate)
      checkEvidence?.(candidate)
      checkRights(authority, approved.rights, outputs)
      await checkTransition?.(site, next.previous, candidate, action)
      if (action === 'publish') {
        for (const digest of outputs) put(site, read(root, digest, objectLimit), objectLimit)
        await validateCandidate(site, id)
      }
      // Keep the signed intent privately even if the pointer rename subsequently fails.
      put(join(root, 'receipts'), Buffer.from(JSON.stringify(receipt)))
      checkTime(approved, candidate)
      checkEvidence?.(candidate)
      atomic(join(site, 'latest.json'), next)
      return next
    })
  }
  return { publish, verifyPublished }
}
