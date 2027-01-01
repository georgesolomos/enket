import { z } from 'zod'
import type { Detail } from './ingest/source.ts'
import { interpret } from './interpret/rules.ts'
import type { Issue } from './interpret/bands.ts'

const root = '/electricityContract'
const label = z.string().trim().min(1)
const labels = z.array(label).min(1)
const postcodes = z.array(z.string().regex(/^\d{4}$/))
const record = z.record(z.string(), z.unknown())
const instant = z.iso.datetime({ offset: true })
const amount = z.string().regex(/^-?\d+(?:\.\d+)?$/)
const text = (v: unknown) => label.safeParse(v).data ?? null
const postcodeList = postcodes.min(1)
const records = record.array()

export type Blocker = Issue & {
  code?:
    | 'feed-in-entitlement'
    | 'tier'
    | 'revision-mismatch'
    | 'revision-start'
    | 'revision-end'
    | 'unknown-clock'
    | 'partial-contract-day'
  affects: 'imports' | 'exports' | 'supply' | 'benefits' | 'total'
}

// Research holds from audit/sample.md. Each key includes the brand,
// full ID, and exact update. Only these captured revisions inherit
// the conflict. A match adds a hold and cannot approve a price.
const reviewed = {
  threeForFree: 'agl/AGL1175228MRE2@EME/2026-12-09T04:45:24.881Z',
  solarSavers: 'agl/AGL1067273MRE3@EME/2026-12-09T04:45:50.864Z',
  zerohero: 'globird/GLO1127666MRE2@EME/2026-07-03T07:56:29.600Z',
  alintaDemand: 'alinta/ALI1115536MRE8@EME/2026-11-23T14:05:22.426Z',
}

function auditHolds(d: Detail, block: (item: Blocker) => void) {
  const key = [d.brand, d.planId, d.lastUpdated].join('/')
  switch (key) {
    case reviewed.threeForFree:
      block({
        affects: 'imports',
        path: root + '/tariffPeriod',
        reason: 'Published free hours conflict with the product page. Confirm the SA window.',
      })
      break
    case reviewed.solarSavers:
      block({
        affects: 'exports',
        path: root + '/solarFeedInTariff',
        reason: 'Reconcile the billing-period average with the published P1Y blocks.',
      })
      break
    case reviewed.zerohero:
      block({
        affects: 'imports',
        path: root + '/tariffPeriod',
        reason: 'Check the daily allowance against the 28-day fair-use condition.',
      })
      block({
        affects: 'benefits',
        path: root + '/incentives',
        reason:
          'The evening credit includes the base FiT. Check low-import equality, the duplicate annual discount and event enrolment.',
      })
      break
    case reviewed.alintaDemand:
      block({
        affects: 'imports',
        path: root + '/tariffPeriod/0/demandCharges',
        reason: 'Confirm demand units, seasonal limits and measurement period.',
      })
  }
}

function householdConstraints(detail: Detail) {
  const contract = detail.electricityContract
  const geography = record.safeParse(detail['geography']).data
  return {
    effectiveFrom: instant.safeParse(detail['effectiveFrom']).data ?? null,
    effectiveTo:
      detail['effectiveTo'] === undefined
        ? null
        : (instant.safeParse(detail['effectiveTo']).data ?? 'invalid'),
    distributors: labels.safeParse(geography?.['distributors']).data ?? null,
    includedPostcodes: postcodeList.safeParse(geography?.['includedPostcodes']).data ?? null,
    excludedPostcodes:
      geography?.['excludedPostcodes'] === undefined
        ? []
        : (postcodes.safeParse(geography['excludedPostcodes']).data ?? null),
    meterTypes: labels.safeParse(contract['meterTypes']).data ?? null,
    eligibility:
      contract['eligibility'] === undefined
        ? []
        : (records.safeParse(contract['eligibility']).data ?? null),
    terms: text(contract['terms']),
  }
}

function checkPrices(interpretation: ReturnType<typeof interpret>, block: (item: Blocker) => void) {
  for (const affects of ['imports', 'exports'] as const) {
    const pricing = interpretation[affects]
    for (const issue of pricing.issues) block({ affects, ...issue })
    for (const band of pricing.bands) {
      if (band.rates.length > 1 || band.rates.some((r) => r.volume !== undefined))
        block({
          affects,
          code: 'tier',
          path: band.path,
          reason: 'Confirm tier order, shared allowance and reset period',
        })
    }
  }
  for (const term of interpretation.unverifiedTerms) {
    if (term.kind === 'hourly-cap')
      block({
        affects: 'imports',
        path: term.path,
        reason: 'Check hourly cap alongside the published import tiers',
      })
  }
  if (interpretation.freeImport.length === 0) {
    for (const lead of interpretation.leads.filter((l) => l.kind === 'free-import'))
      block({
        affects: 'imports',
        path: lead.path,
        reason: 'Reconcile the advertised free period with the structured import rates',
      })
  }
}

function taxStatements(d: Detail) {
  // GST language can differ between individual feed-in entries and fees.
  const taxEvidence: { path: string; statement: string }[] = []
  function visit(value: unknown, path: string) {
    if (typeof value === 'string' && /\bGST\b/i.test(value))
      taxEvidence.push({ path, statement: value })
    else if (value && typeof value === 'object')
      for (const [key, child] of Object.entries(value))
        visit(child, path + '/' + key.replaceAll('~', '~0').replaceAll('/', '~1'))
  }
  visit(d, '')
  return taxEvidence
}

// Preserve every offered benefit for inspection. Even a unique feed-in
// entry needs a separate entitlement and energy-origin decision.
function benefitConditions(
  contract: Detail['electricityContract'],
  block: (item: Blocker) => void,
) {
  return (['solarFeedInTariff', 'incentives', 'discounts'] as const).flatMap((kind) => {
    if (contract[kind] === undefined) return []
    const path = root + '/' + kind
    const items = records.safeParse(contract[kind]).data
    const affects = kind === 'solarFeedInTariff' ? 'exports' : 'benefits'
    if (!items) block({ affects, path, reason: 'Malformed benefit conditions' })
    if (kind === 'solarFeedInTariff' && items && items.length > 1)
      block({
        affects,
        path,
        reason:
          'Confirm which feed-in entries are complementary, alternative or cumulative before combining them',
      })
    if (items?.length)
      block({
        affects,
        path,
        ...(kind === 'solarFeedInTariff' ? { code: 'feed-in-entitlement' as const } : {}),
        reason:
          kind === 'solarFeedInTariff'
            ? 'Confirm feed-in entitlement and permitted energy origin'
            : 'Confirm benefit conditions and stacking before applying credits',
      })
    return (items ?? []).map((item, i) => ({
      kind,
      path: path + '/' + i,
      name: text(item['displayName']),
      description: text(item['description']),
      eligibility: text(item['eligibility']),
      payerType: text(item['payerType']),
      scheme: text(item['scheme']),
    }))
  })
}

/**
 * Preserve the full validated detail and separate blockers by the amounts
 * they affect. This private record contains evidence that must stay out of
 * the published catalogue.
 */
export function normalise(d: Detail) {
  const interpretation = interpret(d)
  const c = d.electricityContract
  const blockers: Blocker[] = []
  const block = (item: Blocker) => blockers.push(item)
  const constraints = householdConstraints(d)
  const supply = c.tariffPeriod.map((p, i) => {
    const path = root + '/tariffPeriod/' + i
    const dailyAUD = amount.safeParse(p['dailySupplyCharge']).data ?? null
    if (dailyAUD === null || p['dailySupplyChargeType'] !== 'SINGLE')
      block({
        affects: 'supply',
        path: path + '/dailySupplyCharge',
        reason: 'Missing or unsupported daily supply charge',
      })
    return {
      path,
      dailyAUD,
      type: text(p['dailySupplyChargeType']),
      startDate: text(p['startDate']),
      endDate: text(p['endDate']),
    }
  })

  // Preserve reason order across supply, energy, benefits, and extras.
  checkPrices(interpretation, block)
  const benefits = benefitConditions(c, block)

  for (const [key, reason] of [
    ['controlledLoad', 'Confirm controlled load applicability and separate consumption'],
    ['fees', 'Check fee amounts, frequency and applicability'],
    ['greenPowerCharges', 'Check applicable GreenPower charges'],
  ] as const) {
    const value = c[key]
    if (value !== undefined && !(Array.isArray(value) && !value.length))
      block({ affects: 'total', path: root + '/' + key, reason })
  }
  if (d['meteringCharges'] !== undefined)
    block({
      affects: 'total',
      path: '/meteringCharges',
      reason: 'Check additional metering charges',
    })
  if (c['terms'] !== undefined && !constraints.terms)
    block({ affects: 'total', path: root + '/terms', reason: 'Malformed terms' })
  auditHolds(d, block)

  return {
    format: 'enket.offer' as const,
    version: 1 as const,
    detail: d,
    interpretation,
    constraints,
    benefits,
    supply,
    priceTerms: {
      fixed: typeof c['isFixed'] === 'boolean' ? c['isFixed'] : null,
      variation: text(c['variation']),
      taxEvidence: taxStatements(d),
    },
    blockers,
  }
}
export type NormalisedOffer = ReturnType<typeof normalise>
