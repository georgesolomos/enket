import { reviewedSnapshots, validateCandidate } from './candidate.ts'
import { publisher } from './release.ts'

const historical = publisher({
  validateCandidate,
  requireReview(id) {
    if (!Object.values(reviewedSnapshots).includes(id)) throw Error('Unreviewed projection')
  },
})

/** Reopen the current regional-5 pointer, snapshot and all its historical files. */
export const verifyPublished = historical.verifyPublished
/** Activate a signed historical transition only for a pinned regional-5 projection. */
export const publish = historical.publish
