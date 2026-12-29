import { snapshot } from '../home/snapshot.ts'
import { manifest, openRegion } from '../home/regions.ts'
import type { buildRegionalRelease } from './regional-release.ts'
import { objectLimit } from '../static.ts'
import { decodeText, canonical, hash, put, read } from './store.ts'

type Release = Awaited<ReturnType<typeof buildRegionalRelease>>

const eme =
  'Based on Energy Made Easy product data via AER © Commonwealth of Australia and the listed retailers. Enket selected and adapted the facts. No endorsement.'
const credits = [
  eme,
  'Victorian Energy Compare via AER, State of Victoria and listed retailers. Enket selected and adapted the facts.',
  'Western Power area · Synergy July 2026 standard prices and Midday Saver.',
  'Broome town · Government of Western Australia July 2026 household prices and Horizon Power service area.',
  'Darwin City · Northern Territory revised 2026–27 electricity pricing order and Jacana Energy.',
  'Supplementary localities checked with Australia Post. Confirm local network supply.',
]

/** Limit a first release to Ausgrid while retaining every neighbour on its routes. */
export function ausgridOnly(release: Release): Release {
  const { locations, files } = release.manifest
  const raw = release.files['Ausgrid']
  if (!raw) throw Error('Missing Ausgrid file')
  return {
    manifest: {
      ...release.manifest,
      locations: locations.filter((row) => row.networks.includes('Ausgrid')),
      files: files.filter((row) => row.distributor === 'Ausgrid'),
    },
    files: { Ausgrid: raw },
  }
}

// The projections have strict schemas. Also reject ambiguous encodings, experimental
// corrections, quotes and successor rehearsals even in otherwise compatible files.
async function checkFile(index: Release['manifest'], raw: string, expected: string) {
  if (Buffer.byteLength(raw) > objectLimit) throw Error('Static file too large')
  if (hash(raw) !== expected) throw Error('Wrong regional bytes')
  await openRegion(index, raw)
  const data = JSON.parse(raw)
  if (
    JSON.stringify(data) !== raw ||
    data.successors.length ||
    data.creditReviews?.length ||
    data.pilot?.quote
  )
    throw Error('Not a publication projection')
}

/**
 * Stage only the manifest and named regional projections in private storage.
 * The returned SHA-256 commits to all exact bytes, routes, dates and credits.
 * Reopen the snapshot and each file within the static byte limit before returning.
 * This is a review target only. Staging cannot authorise distribution.
 */
export async function stageCandidate(root: string, release: Release) {
  const index = manifest.parse(release.manifest)
  for (const { distributor, sha256 } of index.files) {
    const raw = release.files[distributor]
    if (!raw) throw Error('Missing regional file')
    await checkFile(index, raw, sha256)
    put(root, Buffer.from(raw), objectLimit)
  }
  const local = index.locations.every((row) => row.networks.includes('Ausgrid'))
  const content = snapshot.parse({
    schema: 'static-1',
    coverage: 'partial',
    manifest: index,
    attribution: local ? [eme] : credits,
  })
  const id = put(root, Buffer.from(canonical(content)), objectLimit)
  await validateCandidate(root, id)
  return id
}

/** Reopen every staged or published byte before relying on a snapshot. No directory copy. */
export async function validateCandidate(root: string, id: string) {
  const raw = decodeText(read(root, id, objectLimit))
  const content = snapshot.parse(JSON.parse(raw))
  if (canonical(content) !== raw) throw Error('Noncanonical snapshot')
  for (const { sha256 } of content.manifest.files)
    await checkFile(content.manifest, decodeText(read(root, sha256, objectLimit)), sha256)
  return content
}

// P11c provenance review only. A matching projection still needs a separate
// human release decision and rights evidence for the index and every file.
export const reviewedSnapshots = {
  limited: '4f38c4ff4b5c004893435237a511062f6debbfe529c62d59960a09c55ed70fb3',
  ausgrid: 'bfdcec7da62aa910b239bf45ef12dfa5b60a62eb885983b535b8e39cd781e941',
  national: 'ddc59f9678b0e46ba00de107e9e1a15c7d3c3bb9595c05217552a61cec21e3ce',
  joined: 'de8612b37957052ab3cc51ddd5d7c589943341e9d245ed4c8eef5d878c980a21',
}
