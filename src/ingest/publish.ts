import { ausgridOnly, reviewedSnapshots, stageCandidate, validateCandidate } from './candidate.ts'
import { nationalSample } from './national-sample.ts'
import { buildRegionalRelease } from './regional-release.ts'

const root = '.enket/publication'
async function command([action, target, ...extra]: string[]) {
  if (extra.length) throw Error()
  if (action === 'build' && (target === 'ausgrid' || target === 'national')) {
    const release = await buildRegionalRelease(nationalSample)
    const id = await stageCandidate(root, target === 'ausgrid' ? ausgridOnly(release) : release)
    if (id !== reviewedSnapshots[target]) throw Error()
    return id
  }
  if (action === 'validate' && target) {
    const { manifest, attribution } = await validateCandidate(root, target)
    return {
      snapshot: target,
      reviewedProjection: Object.values(reviewedSnapshots).includes(target),
      generatedAt: manifest.generatedAt,
      reviewAfter: manifest.reviewAfter,
      files: manifest.files.length,
      attribution,
    }
  }
  throw Error()
}

try {
  console.log(await command(process.argv.slice(2)))
} catch {
  console.error('Static release held. Check the command and private inputs.')
  process.exitCode = 1
}
