import { join } from 'node:path'
import { ausgridOnly, reviewedSnapshots, stageCandidate, validateCandidate } from './candidate.ts'
import { nationalSample } from './national-sample.ts'
import { publish, verifyPublished } from './publication.ts'
import { buildRegionalRelease } from './regional-release.ts'
import { ausgrid } from './regional-reviews.ts'

// A narrower selection, without changing any terms or asserting a market withdrawal.
function limitedInputs() {
  const reviews = [ausgrid[1]]
  const keys = Object.values(ausgrid[1].keys)
  const observations = Object.fromEntries(
    keys.map((key) => [key, nationalSample.observations[key]!]),
  )
  return { ...nationalSample, reviews, observations, strategies: [] }
}

/** Run one offline operator step. Keep the signing authority outside candidate storage. */
export async function publicationCommand(workspace: string, [action, target, ...extra]: string[]) {
  const root = join(workspace, 'publication')
  if (extra.length) throw Error('Unexpected arguments')
  if (
    action === 'build' &&
    (target === 'ausgrid' || target === 'national' || target === 'limited')
  ) {
    const release = await buildRegionalRelease(
      target === 'limited' ? limitedInputs() : nationalSample,
    )
    const id = await stageCandidate(root, target === 'national' ? release : ausgridOnly(release))
    if (id !== reviewedSnapshots[target]) throw Error('Unreviewed build')
    return id
  }
  if (action === 'validate' && target) {
    if (!Object.values(reviewedSnapshots).includes(target)) throw Error('Unreviewed projection')
    const { manifest, attribution } = await validateCandidate(root, target)
    return {
      snapshot: target,
      reviewedProjection: true,
      generatedAt: manifest.generatedAt,
      reviewAfter: manifest.reviewAfter,
      files: manifest.files.map(({ distributor, sha256 }) => ({ distributor, sha256 })),
      attribution,
    }
  }
  if (action === 'verify' && !target) return verifyPublished(root)
  if ((action === 'publish' || action === 'rollback') && target)
    return publish(root, join(workspace, 'release-authority'), action, target)
  throw Error('Unknown command')
}

if (import.meta.main) {
  try {
    console.log(JSON.stringify(await publicationCommand('.enket', process.argv.slice(2)), null, 2))
  } catch {
    console.error(
      'Static release held. Check the command, projection, current pointer, operator decision, rights evidence and deadlines.',
    )
    process.exitCode = 1
  }
}
