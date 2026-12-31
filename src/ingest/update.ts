import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { digest } from '../national/terms.ts'
import { editionChanges, preserveNotices, openEdition, stageEdition } from './edition.ts'
import { publisher } from './release.ts'
import { atomic, canonical, decodeText, put } from './store.ts'

type Edition = Awaited<ReturnType<typeof openEdition>>
const json = (path: string): unknown => JSON.parse(decodeText(readFileSync(path)))

/** Report collection failures and the earliest listed offer end for inspection.
 * An offer end affects only that revision, never a whole catalogue. */
export function recheck(edition: Edition) {
  let first = Infinity
  let failed = false
  for (const network of edition.networks) {
    for (const group of network.listings ?? []) {
      for (const offer of group.offers)
        if (offer.effectiveTo) first = Math.min(first, Date.parse(offer.effectiveTo))
    }
    for (const row of network.rows) {
      failed ||= row.failed
      if (row.effectiveTo) first = Math.min(first, Date.parse(row.effectiveTo))
    }
  }
  return { failed, firstOfferEnd: Number.isFinite(first) ? new Date(first).toISOString() : null }
}

function operator(authority: string, root: string) {
  return publisher({
    validateCandidate: openEdition,
    requireReview(id) {
      const reviewed = z.array(digest).parse(json(join(authority, 'reviewed.json')))
      if (!reviewed.includes(id)) throw Error('Unreviewed national snapshot')
    },
    async checkTransition(site, current, candidate, action) {
      if (!current) return
      // A damaged live file can itself be the reason for rollback.
      const prior = await openEdition(action === 'rollback' ? root : site, current)
      if (action === 'rollback') preserveNotices(prior, candidate, action)
      else editionChanges(prior, candidate)
    },
    checkEvidence(candidate) {
      if (candidate.networks.some((p) => p.listings || p.sites.some((s) => s.gaps)))
        throw Error('Inspection-only inventory')
      if (recheck(candidate).failed) throw Error('Check collection failures')
    },
  })
}

/** Run one national catalogue operation. Only full, signed transitions can touch
 * the site. A rehearsal baseline affects only the private report. */
export async function updateCommand(workspace: string, [action, target, base, ...extra]: string[]) {
  const root = join(workspace, 'national')
  const authority = join(workspace, 'national-authority')
  const { publish, verifyPublished } = operator(authority, root)
  if (extra.length || (base !== undefined && action !== 'diff')) throw Error('Unexpected arguments')
  if (action === 'verify' && target === undefined) return verifyPublished(root)
  if (action === 'build' && target && /^[a-z0-9-]+$/.test(target))
    return stageEdition(root, json(join(workspace, 'editions', target + '.json')))
  const id = digest.parse(target)
  if (action === 'rollback' || action === 'publish') return publish(root, authority, action, id)
  const next = await openEdition(root, id)
  if (action === 'validate') {
    const { generatedAt, files } = next.manifest
    return { snapshot: id, generatedAt, files: files.map((f) => f.sha256), ...recheck(next) }
  }
  if (action !== 'diff') throw Error('Unknown command')
  const from =
    base === undefined ? ((await verifyPublished(root))?.snapshot ?? null) : digest.parse(base)
  const source = base === undefined ? join(root, 'site', 'v1') : root
  const prior = from ? await openEdition(source, from) : null
  const report = { from, snapshot: id, ...editionChanges(prior, next), ...recheck(next) }
  return { from, snapshot: id, report: put(join(root, 'reports'), Buffer.from(canonical(report))) }
}

if (import.meta.main) {
  try {
    console.log(JSON.stringify(await updateCommand('.enket', process.argv.slice(2))))
  } catch (error) {
    process.exitCode = 1
    console.error('National update held. Check the private diagnostic.')
    try {
      atomic('.enket/national/diagnostic.json', {
        at: new Date().toISOString(),
        reason: String(error),
      })
    } catch {
      console.error('Could not store diagnostic.')
    }
  }
}
