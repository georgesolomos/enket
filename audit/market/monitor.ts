import { canonical, hash } from '../../src/ingest/store.ts'
import type { Detail } from '../../src/ingest/source.ts'

/** Characterise the contract without embedding any retailer prose.
 * Equal field names alone do not establish equivalent terms. */
export function structureOf(detail: Detail) {
  function shape(value: unknown): unknown {
    if (Array.isArray(value)) return [...new Set(value.map((x) => canonical(shape(x))))].sort()
    if (!value || typeof value !== 'object') return typeof value
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        /UType$|^(pricingModel|type|category|scheme|payerType|period|measureUnit|timeZone|term|chargePeriod|measurementPeriod)$/.test(
          k,
        )
          ? v
          : shape(v),
      ]),
    )
  }
  return hash(canonical(shape(detail)))
}

type Outcome = { status: string; value?: string | undefined; reasons?: string[] | undefined }
type Record = {
  endpoint: string
  planId: string
  lastUpdated: string | null
  sha256: string
  distributor: string
  codes: string[]
  homes: Outcome[]
}
const key = (r: Record) => canonical([r.endpoint, r.planId, r.distributor])
function index(rows: Record[]) {
  const map = new Map<string, Map<string, Record>>()
  for (const r of rows) {
    const id = key(r)
    const area = map.get(id) ?? new Map<string, Record>()
    if (r.homes.length !== 4 || !r.codes.length) throw Error('Incomplete outcome')
    for (const code of r.codes) {
      if (area.has(code)) throw Error('Duplicate outcome')
      area.set(code, r)
    }
    map.set(id, area)
  }
  return map
}

// Compare the same household on the same supply. An absent revision
// requires investigation even when an unrelated cheaper option appeared.
export function lostComparisons(before: Record[], after: Record[]) {
  const current = index(after)
  const losses = []
  for (const area of index(before).values()) {
    for (const [postcode, r] of area) {
      const next = current.get(key(r))?.get(postcode)
      const lost = r.homes.flatMap((a, i) => {
        const b = next?.homes[i]
        if (b?.status === 'annual') return []
        if (a.status === 'partial' && b?.status !== 'partial')
          return [
            {
              home: i,
              previous: 'partial',
              status: b?.status ?? 'absent',
              reasons: b?.reasons ?? [],
            },
          ]
        if (a.status !== 'annual') return []
        return [{ home: i, status: b?.status ?? 'absent', reasons: b?.reasons ?? [] }]
      })
      if (lost.length)
        losses.push({
          endpoint: r.endpoint,
          planId: r.planId,
          distributor: r.distributor,
          postcode,
          sameSource: r.sha256 === next?.sha256 && r.lastUpdated === next.lastUpdated,
          lost,
        })
    }
  }
  return losses
}

type Terms = ReturnType<typeof import('../../src/ingest/compile.ts').compilePlan>
export function componentGaps(terms: Terms) {
  const gaps = new Set(terms.holds)
  if (terms.sellGap) gaps.add('export ' + terms.sellGap)
  for (const { rate } of terms.circuits ?? []) {
    if (!rate) gaps.add('circuit structure')
    else if (rate.supplyAUD === null) gaps.add('circuit supply')
  }
  if (terms.enrolment === 'disputed') gaps.add('enrolment')
  return [...gaps]
}
type Entry = Pick<Record, 'endpoint' | 'planId' | 'sha256' | 'lastUpdated'> & {
  structure?: string
  gaps?: string[]
}
// A changed amount or condition may leave the schema and annual count unchanged.
export function changesSince(before: Entry[], after: Entry[]) {
  const id = (r: Entry) => canonical([r.endpoint, r.planId])
  const old = new Map(before.map((r) => [id(r), r]))
  const known = new Set(before.map((r) => r.structure).filter(Boolean))
  const changes = []
  const fresh = new Map<string, string>()
  for (const r of after) {
    const prior = old.get(id(r))
    if (r.structure && !known.has(r.structure) && !fresh.has(r.structure))
      fresh.set(r.structure, r.planId)
    const gaps = r.gaps?.filter((x) => !prior?.gaps?.includes(x)) ?? []
    if (!prior || r.sha256 !== prior.sha256 || r.lastUpdated !== prior.lastUpdated || gaps.length)
      changes.push({
        endpoint: r.endpoint,
        planId: r.planId,
        prior: prior?.sha256 ?? null,
        current: r.sha256,
        gaps,
      })
    old.delete(id(r))
  }
  return {
    structureBaseline: known.size > 0,
    newStructures: [...fresh],
    changes,
    absent: [...old.keys()],
  }
}

// Associate each observed hold with its next investigation, never with an
// exclusion. Keep model limitations visible even when source work comes first.
export function investigation(reason: string) {
  const rules = [
    [
      /missing-solar-yield/,
      'evidence',
      'Map a verified local solar profile before sizing imports and exports.',
    ],
    [
      /missing-supply|missing-circuit-supply|circuit supply/,
      'evidence',
      'Confirm the daily charge for each meter before adding fixed costs.',
    ],
    [
      /controlled-load|circuit structure/,
      'terms',
      'Check dates, switching, and metered load before allocating overnight purchases.',
    ],
    [
      /meter charge|additional fees/,
      'evidence',
      'Confirm the installation and applicable fee before ranking recurring costs.',
    ],
    [
      /offer-end|retailer-end/,
      'evidence',
      'Obtain dated successor prices before extending the estimate.',
    ],
    [
      /demand|peak/,
      'terms',
      'Reconcile peak interval, units, calendar, and billing basis before charging for peaks.',
    ],
    [
      /wholesale|adjusted|purchase unresolved/,
      'external',
      'Obtain the adjustment formula and matching price series for imports or exports.',
    ],
    [
      /free|allowance|tier|fair-use/,
      'terms',
      'Resolve hours, reset, and excess rates before choosing a charge window.',
    ],
    [
      /export|control|participation|subscription/,
      'terms',
      'Check credit tiers, control, caps, and stacking before selling stored energy.',
    ],
    [
      /example-only|energy-component|missing-unit|disputed/,
      'evidence',
      'Confirm access and units before extending a shorter comparison.',
    ],
    [
      /changed reviewed/,
      'evidence',
      'Reconcile the new revision with the previous correction before switching.',
    ],
  ] as const
  const match = rules.find(([p]) => p.test(reason))
  return {
    work: match?.[1] ?? 'engine',
    action:
      match?.[2] ??
      'Trace the source field and implement or correct the unsupported calculation before ranking.',
  }
}

// Compare the lowest annual estimates in the private study, including ties.
// A plan can change the choice without any other offer losing a price.
type Lead = { value: number; plans: string[] }
function leaders(rows: Record[]) {
  const result = new Map<string, Lead>()
  for (const row of rows) {
    const plan = canonical([row.endpoint, row.planId])
    row.homes.forEach((outcome, home) => {
      if (outcome.status !== 'annual') return
      const value = Number(outcome.value)
      if (!outcome.value?.trim() || !Number.isFinite(value)) throw Error('Missing annual amount')
      for (const code of row.codes) {
        const key = code + '/' + home
        const prior = result.get(key)
        if (!prior || value < prior.value) result.set(key, { value, plans: [plan] })
        else if (value === prior.value) prior.plans.push(plan)
      }
    })
  }
  return result
}

export function changedLeaders(before: Record[], after: Record[]) {
  const old = leaders(before)
  const current = leaders(after)
  const changes = []
  for (const key of new Set([...old.keys(), ...current.keys()])) {
    const a = old.get(key)
    const b = current.get(key)
    const choice = canonical(a?.plans.sort() ?? []) !== canonical(b?.plans.sort() ?? [])
    if (!choice && a?.value === b?.value) continue
    const [postcode, home] = key.split('/')
    changes.push({ postcode, home: Number(home), choice, before: a ?? null, after: b ?? null })
  }
  return changes
}
