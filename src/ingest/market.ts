import { keyInput, type Listing, type Projection } from '../national/regions.ts'
import { revision, type Recurring } from '../national/terms.ts'
import { hash } from './store.ts'
import type { storedBenefits } from './benefits.ts'
import type { compilePlan } from './compile.ts'

type Components = ReturnType<typeof compilePlan>
const unknown = { default: null, periods: [] }

/** Project one independently scoped candidate from a complete capture.
 * An unresolved export price holds only exported energy. The separate
 * circuit is never a purchase channel for the battery. */
export function marketRow(
  offer: Listing,
  distributor: string,
  postcode: string,
  reviewedAt: string,
  t: Components,
  approve?: ReturnType<typeof storedBenefits>,
) {
  const { purchase, credit, charges, requires, enrolment, vpp } = t
  const clock = purchase?.clock ?? 'AEST'
  const buy = purchase?.buy ?? unknown
  const checks = [...t.checks]
  const holds = [...t.holds]
  if (
    purchase &&
    !Number(buy.default) &&
    buy.periods.every(
      (p) =>
        !Number(p.price) &&
        (!p.allowance || p.allowance === 'uncapped' || !Number(p.allowance.excess)),
    )
  ) {
    holds.push('confirm subscription allowance and battery control')
  }
  const circuits = (t.circuits ?? []).flatMap(({ index, rate }) => {
    if (!rate) return []
    const { defaultKWh, ...facts } = rate
    return [{ index, ...facts }]
  })
  if (buy.periods.some((p) => p.pool !== undefined))
    checks.push('one daily purchase allowance shared across split hours')
  if (offer.controlledLoad) checks.push('confirm the separate circuit and overnight access')
  if (
    offer.offerType === 'STANDING' &&
    clock === 'AEST' &&
    /solar sharer/i.test(offer.name) &&
    distributor !== 'Energex' &&
    buy.periods.some((p) => p.price !== null && Number(p.price) === 0)
  ) {
    holds.push('confirm local free hours against the standing offer')
  }
  const automatic = {
    ...(t.peak && { peak: t.peak }),
    ...(t.averageMonths && { averageMonths: t.averageMonths }),
    holds,
    circuits,
    guaranteed: charges.discount?.guaranteed ?? null,
    changes: charges.changes,
    metering: charges.metering,
    ...(charges.greenDaily && { greenDaily: charges.greenDaily }),
    membership: charges.membership,
  }
  const row: Recurring = {
    ...offer,
    distributor,
    postcode,
    key: '',
    reviewedAt,
    checks,
    failed: false,
    enrolment,
    vpp,
    requires,
    retailerControl: t.control ? 'assumed-required' : 'not-indicated',
    kind: 'recurring',
    clock,
    purchaseGST: 'add-10-percent',
    supplyAUD: charges.daily,
    schedule: {
      clock,
      buy,
      sell: credit?.sell ?? unknown,
      ...(charges.rebate && { rebate: charges.rebate }),
    },
    imports: null,
    importHold: null,
    automatic,
    directAUDPerKWh: null,
    creditDates: credit?.creditDates ?? null,
    sale: null,
    reward: null,
    payment: charges.discount?.payment ?? null,
  }
  // Source components can be shared by several distributors. A scoped
  // decision must never mutate the input seen by the next network.
  const scoped = approve ? structuredClone(row) : row
  approve?.(scoped)
  return revision.parse({ ...scoped, key: hash(keyInput(scoped, postcode)) })
}

type Source = {
  sha256: string
  endpoint: string
  planId: string
  lastUpdated: string
  type: string
  networks: string[]
  codes: string[]
  compiled: Components
}

/** Replace exact listing groups only. Existing reviewed prices and sites
 * remain authoritative. A caller must reconcile the entire resulting
 * edition with the source inventory before relying on its coverage. */
export function priceListings(
  p: Projection,
  byDigest: Map<string, Source>,
  at: string,
  approve?: ReturnType<typeof storedBenefits>,
): Projection {
  const { listings, ...base } = p
  const rows = [...p.rows]
  const shared = [...(p.shared ?? [])]
  for (const g of listings ?? []) {
    const [postcode, ...postcodes] = g.postcodes
    const keys = []
    for (const r of g.offers) {
      const source = byDigest.get(r.sha256)
      if (
        !source ||
        source.endpoint !== r.endpoint ||
        source.planId !== r.planId ||
        source.lastUpdated !== r.lastUpdated ||
        source.type !== r.offerType ||
        !source.networks.includes(p.distributor)
      )
        throw Error('Changed listing source')
      const possible = new Set(source.codes)
      if (!postcode || g.postcodes.some((c) => !possible.has(c))) throw Error('Outside source area')
      const row = marketRow(r, p.distributor, postcode, at, source.compiled, approve)
      rows.push(row)
      keys.push(row.key)
    }
    if (postcodes.length) shared.push({ postcodes, keys })
  }
  return { ...base, rows, ...(shared.length && { shared }) }
}
