import { canonical, hash } from '../../src/ingest/store.ts'
import { revision, type Revision } from '../../src/national/terms.ts'
import { scopeOf } from '../../src/national/regions.ts'
import type { Detail } from '../../src/ingest/source.ts'

// An in-memory load test for the current format. A failed review gets no
// prices, permissions, or enrolment. No such record is stored or served.
export function diagnosticRow(
  detail: Detail,
  source: { endpoint: string; sha256: string; observedAt: string },
  area: { distributor: string; postcode: string },
  at: string,
  reviewed?: Revision,
) {
  const { planId, lastUpdated } = detail
  const scope = scopeOf({ ...area, endpoint: source.endpoint, planId, lastUpdated })
  const key = hash(canonical([scope, source.sha256]))
  if (reviewed) {
    if (
      reviewed.key !== key ||
      reviewed.sha256 !== source.sha256 ||
      canonical(scopeOf(reviewed)) !== canonical(scope)
    )
      throw Error('Review scope changed')
    return reviewed
  }
  return revision.parse({
    ...source,
    ...scope,
    key,
    name: detail.displayName,
    offerType: detail['type'],
    effectiveFrom: detail['effectiveFrom'],
    effectiveTo: detail['effectiveTo'] ?? null,
    reviewedAt: at,
    expiresAt: null,
    failed: true,
    checks: ['diagnostic only', 'unreviewed'],
    enrolment: 'disputed',
    requires: [],
    vpp: 'not-indicated',
    retailerControl: 'not-indicated',
    controlledLoad: detail.electricityContract['controlledLoad'] !== undefined,
    kind: 'recurring',
    clock: 'LOCAL',
    imports: null,
    importHold: 'import-terms',
    supplyAUD: null,
    purchaseGST: 'included',
    creditDates: null,
    directAUDPerKWh: null,
    sale: null,
    reward: null,
    payment: null,
  })
}
