// Local rehearsal only. Generation dates are fixed, not a freshness claim.
import { writeRegionalRelease } from '../../src/ingest/regional-release.ts'
import { regionalSample } from '../../src/ingest/regional-reviews.ts'

await writeRegionalRelease('.enket/p11a/sample', regionalSample)
