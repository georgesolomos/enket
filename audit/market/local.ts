import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import { openEdition } from '../../src/ingest/edition.ts'
import { atomic, canonical, exclusive, read } from '../../src/ingest/store.ts'
import { digest, instant } from '../../src/national/terms.ts'
import { objectLimit } from '../../src/static.ts'

export const local = z.string().regex(/^\.enket\/[\w/-]+$/)
const target = z.object({ store: local, id: digest })
const baselineConfig = target
  .extend({
    ledger: local,
    report: z.string().regex(/^\.enket\/[\w/-]+(?:\.ndjson)?$/),
    ownerPlans: z
      .string()
      .regex(/^\.enket\/[\w/-]+\.json$/)
      .optional(),
    benefits: z
      .string()
      .regex(/^\.enket\/[\w/-]+\.json$/)
      .optional(),
  })
  .strict()

export function baseline(path: string) {
  return baselineConfig.parse(JSON.parse(readFileSync(path, 'utf8')))
}

const previous = '.enket/market-baseline.json'
const current = '.enket/market-latest.json'
export const selectors = [previous, current]

// Only completed assessments qualify. Directory names and modification
// times cannot distinguish a new catalogue from an old replay.
function assessment(root: string, value: unknown) {
  const { store, id } = target.parse(value)
  const path = join(root, store)
  const report = JSON.parse(readFileSync(join(dirname(path), 'complete.json'), 'utf8'))
  if (report.snapshot !== id) throw Error('Assessment does not match the local catalogue')
  const index = JSON.parse(read(path, id, objectLimit).toString('utf8'))
  const generatedAt = instant.parse(index.manifest.generatedAt)
  return { store, id, generatedAt }
}

export function latest(root = '.') {
  const config = join(root, previous)
  const file = join(root, current)
  const base = existsSync(config) ? assessment(root, baseline(config)) : undefined
  if (!existsSync(file)) return base
  const next = assessment(root, JSON.parse(readFileSync(file, 'utf8')))
  if (base && Date.parse(base.generatedAt) >= Date.parse(next.generatedAt)) return base
  return next
}

// Keep the operator's active edition and loss comparison baseline independent.
export async function recordAssessment(store: string, id: string, root = '.') {
  const next = assessment(root, { store, id })
  await exclusive(join(root, '.enket/market-site'), async () => {
    const last = latest(root)
    if (last && Date.parse(last.generatedAt) >= Date.parse(next.generatedAt)) return
    atomic(join(root, current), { store, id })
  })
}

// Serve only verified objects reachable from the selected snapshot.
// The browser pointer exists only in memory.
export async function catalogue(store: string, id: string) {
  const { manifest } = await openEdition(store, id)
  const files = new Map<string, string>()
  for (const key of [id, ...manifest.files.map((f) => f.sha256)])
    files.set('/v1/objects/' + key, read(store, key, objectLimit).toString('utf8'))
  files.set(
    '/v1/latest.json',
    canonical({ schema: 'static-1', sequence: 1, previous: null, snapshot: id }),
  )
  return files
}
