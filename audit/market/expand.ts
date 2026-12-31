import { canonical, hash } from '../../src/ingest/store.ts'
import { scopeOf, type Site } from '../../src/national/regions.ts'
import type { Revision } from '../../src/national/terms.ts'

type Source = {
  endpoint: string
  sha: string
  networks: string[]
  codes: string[]
  plan: { planId: string; lastUpdated: string }
}

// Reconstruct a separately committed set of explicit postcode reviews.
// Never use a plan name, a shared network label, or an earlier correction
// to assign a tariff. The network commitment must still match afterwards.
export function scopedRows(template: Revision, source: Source, sites: Site[]) {
  if (
    template.kind !== 'recurring' ||
    template.failed ||
    template.enrolment !== 'conditional' ||
    template.endpoint !== source.endpoint ||
    template.planId !== source.plan.planId ||
    template.lastUpdated !== source.plan.lastUpdated ||
    template.sha256 !== source.sha ||
    source.networks.length !== 1 ||
    source.networks[0] !== template.distributor ||
    !source.codes.includes(template.postcode)
  )
    throw Error('Changed review target')
  const codes = new Set(source.codes)
  return sites
    .filter((s) => codes.has(s.postcode))
    .map(({ postcode }) => {
      const scope = scopeOf({ ...template, postcode })
      return { ...template, postcode, key: hash(canonical([scope, source.sha])) }
    })
}
