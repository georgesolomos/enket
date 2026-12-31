import { canonical, hash } from '../../src/ingest/store.ts'
import { scopeOf, type Site } from '../../src/national/regions.ts'
import type { Recurring, Revision } from '../../src/national/terms.ts'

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

type Addition = {
  site: Site
  reviews: {
    facts: Omit<Recurring, 'postcode' | 'key'>
    postcodes: string[]
  }[]
}

// Each network has its own explicit review, including multi-network details.
// A previously unpriced site also needs a matching local example.
export function reviewedAdditions(
  group: Addition,
  distributor: string,
  sources: Source[],
  sites: Pick<Site, 'postcode' | 'zone'>[],
) {
  const available = new Map(sites.map((s) => [s.postcode, s]))
  return group.reviews.flatMap(({ facts, postcodes }) => {
    const source = sources.find(
      (r) => r.endpoint === facts.endpoint && r.plan.planId === facts.planId,
    )
    if (
      !source ||
      source.sha !== facts.sha256 ||
      source.plan.lastUpdated !== facts.lastUpdated ||
      !source.networks.includes(distributor) ||
      facts.distributor !== distributor ||
      facts.kind !== 'recurring' ||
      facts.failed ||
      facts.enrolment !== 'conditional'
    )
      throw Error('Changed price review')
    const codes = new Set(source.codes)
    return postcodes.map((postcode) => {
      const site = available.get(postcode)
      if (!codes.has(postcode) || !site || site.zone !== group.site.zone)
        throw Error('Outside reviewed supply')
      const scope = scopeOf({ ...facts, postcode })
      return { ...facts, postcode, key: hash(canonical([scope, source.sha])) }
    })
  })
}
