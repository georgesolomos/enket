import { holdSubscription } from './managed-subscription.ts'
import { estimateCircuitFee } from './circuit-sheets.ts'
import { applyBundledSupply } from './vdo.ts'
import { applySaBatteryEstimate } from './sa-battery.ts'
import { flowExports } from './flow-estimate.ts'
import { applyOvoCredit } from './ovo-credit.ts'
import { allUsage } from './overnight.ts'
import { keyInput, type Listing, type Projection } from '../national/regions.ts'
import { revision, type Recurring } from '../national/terms.ts'
import { hash } from './store.ts'
import type { storedBenefits } from './benefits.ts'
import type { compilePlan } from './compile.ts'

type Components = ReturnType<typeof compilePlan>
const unknown = { default: null, periods: [] }

// AER DMO 8 Solar Sharer, July 2026–June 2027. The source marks
// these local wall times as AEST. Never shorten a longer free window
// or move a timed export or demand charge to a different clock.
function localSharer(offer: Listing, distributor: string, reviewedAt: string, t: Components) {
  const sa = distributor === 'SA Power Networks'
  const nsw = [
    'Ausgrid',
    'Endeavour',
    'Essential Energy',
    'Essential Energy Standard',
    'Essential Energy Far West',
  ].includes(distributor)
  const at = Date.parse(reviewedAt)
  if (
    (!sa && !nsw) ||
    !['covau', 'sumo-power', 'tango', 'actewagl'].includes(offer.endpoint) ||
    !offer.observedAt.startsWith('2027-01-01T') ||
    at < Date.parse('2027-01-02T00:00:00Z') ||
    at >= Date.parse('2027-06-30T14:00:00Z') ||
    t.credit?.sell.periods.length ||
    t.peak ||
    t.charges.rebate
  )
    return false
  const bands = t.purchase?.buy.periods.filter((b) => b.price !== null && !Number(b.price)) ?? []
  return (
    bands.length > 0 &&
    bands.every(
      (b) =>
        b.from === (sa ? '12:00' : '11:00') &&
        b.until === (sa ? '15:00' : '14:00') &&
        b.allowance &&
        b.allowance !== 'uncapped' &&
        b.allowance.firstKWh === 24 &&
        b.allowance.excess !== null,
    )
  )
}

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
  let clock = purchase?.clock ?? 'AEST'
  const unresolved = t.overnight && !allUsage(offer, distributor, reviewedAt)
  // The named window can be the default in a compressed schedule.
  // Do not invent an alternative from another time or another plan.
  const buy = unresolved ? unknown : (purchase?.buy ?? unknown)
  const checks = t.checks.filter((c) => c !== 'electric vehicle eligibility for the overnight rate')
  const holds = [...t.holds]
  if (unresolved) {
    checks.push('confirm access to the overnight EV rate')
    holds.push('overnight rate eligibility unresolved')
  } else if (t.overnight)
    checks.push('all usage qualifies overnight with a smart meter and no controlled load')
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
    if (localSharer(offer, distributor, reviewedAt, t)) {
      clock = 'LOCAL'
      checks.push(
        'Solar Sharer uses local time and a daily 24 kWh general allowance. Check daylight saving times.',
      )
    } else holds.push('confirm local free hours against the standing offer')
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
    ...(t.signUp.length && { signUp: t.signUp }),
    vpp,
    requires: [...requires],
    retailerControl: t.control ? 'assumed-required' : 'not-indicated',
    kind: 'recurring',
    clock,
    ...(t.pricingModel && { pricingModel: t.pricingModel }),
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
  if (purchase && !unresolved) holdSubscription(scoped)
  if (offer.endpoint === 'silver-asset' && /Ezi Market: Wholesale/i.test(offer.name))
    scoped.checks.push('Check the membership fee and wholesale prices for purchases and exports.')
  if (t.flow) flowExports(scoped)
  applyOvoCredit(scoped)
  applyBundledSupply(scoped)
  estimateCircuitFee(scoped, t.singleCircuit)
  applySaBatteryEstimate(scoped)
  approve?.(scoped)
  // Reviewed benefits take precedence over omissions in the source.
  const schedule = scoped.schedule
  if (
    t.missingFeedInTariff &&
    scoped.automatic &&
    !scoped.creditDates &&
    schedule?.sell.default === null &&
    !schedule.sell.periods.length &&
    !schedule.stored
  )
    scoped.automatic.missingFeedInTariff = true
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
  // A reviewed price does not override a joining restriction on the
  // same source bytes. Keep the identity and all reviewed costs.
  const rows = p.rows.map((row) => {
    const source = byDigest.get(row.sha256)
    if (!source || row.offerType === 'manual' || !source.networks.includes(p.distributor))
      return row

    const { pricingModel, signUp } = source.compiled
    // Reviewed rows bypass marketRow. Restore the source label even when
    // there are no additional sign-up terms, keeping reviewed prices intact.
    if (
      pricingModel &&
      row.kind === 'recurring' &&
      row.planId === source.planId &&
      row.endpoint === source.endpoint &&
      row.lastUpdated === source.lastUpdated &&
      row.offerType === source.type
    )
      row = { ...row, pricingModel }

    if (!signUp.length) return row
    const terms = [...new Set([...(row.signUp ?? []), ...signUp])]
    return { ...row, signUp: terms, checks: [...new Set([...row.checks, ...terms])] }
  })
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
