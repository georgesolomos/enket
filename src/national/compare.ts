import { comparisonDays, dayMs } from './usage.ts'
import { manualCosts } from './manual.ts'
import {
  scheduleTimeline,
  recurringTimeline,
  timerPeriod,
  shiftPeriod,
  strategyPeriod,
} from './timeline.ts'
import { shiftDay } from './shift.ts'
import { sourceAge } from '../freshness.ts'
import { decisionDate } from '../calendar.ts'
import { access, visible } from './access.ts'
import { exportCurve } from './crossover.ts'
import { annualGap, eveningChange } from './difference.ts'
import { aud } from './day.ts'
import { recurringCosts } from './recurring.ts'
import { routeFor } from '../static.ts'
import { sha256Of } from '../canonical.ts'
import { verifiedRegion, sharedAreas, keyInput, type Projection } from './regions.ts'
import {
  householdSchedule,
  request,
  assumptions,
  type HomeRequest,
  type Query,
  type Settings,
} from './request.ts'
import { evaluateStrategy, dailyOrder } from './strategy.ts'
import { timerDay } from './timer.ts'
import { sumoIncome, type Revision, type Recurring } from './terms.ts'

// Fixed local dates for the summer and winter timer examples. The
// current timer is separately checked against the actual decision date.
const januaryExample = '2027-01-12'
const juneExample = '2027-06-12'

const held = (...reasons: string[]) => ({ status: 'held' as const, reasons })
type Prices = {
  costs: ReturnType<typeof recurringCosts>
  timeline: ReturnType<typeof recurringTimeline>
}
type Cache = Map<string, Prices>

// Owner-approved zero-income scenario on the January Sumo capture.
// Only the historical flat zero qualifies. Never extend a positive
// credit, a stepped rate, or an assumed right to sell stored energy.
function withoutIncome(r: Recurring, home: Settings, date: string) {
  const d = r.creditDates
  const schedule = r.schedule
  return (
    home.solar &&
    home.estimateAtListedRates &&
    date > '2026-12-31' &&
    r.endpoint === 'sumo-power' &&
    r.observedAt.startsWith('2027-01-01T') &&
    (r.offerType === 'MARKET' || r.offerType === 'STANDING') &&
    Date.parse(r.reviewedAt) >= Date.parse('2027-01-02T04:08:00Z') &&
    r.automatic &&
    d &&
    d !== 'revision' &&
    d.from === '2026-04-01' &&
    d.through === '2026-12-31' &&
    schedule?.sell.default === '0.00' &&
    !schedule.sell.periods.length &&
    !schedule.stored &&
    !r.sale &&
    !r.reward
  )
}

// Within a single household visit, identical schedules and cost conditions
// need one ledger. Keep enrolment, refusals, and revision identity separate.
function ledger(r: Recurring, s: Settings, date: string, at: number, cache: Cache) {
  const omitIncome = !!withoutIncome(r, s, date)
  const signature =
    r.automatic && !r.reward
      ? JSON.stringify([
          omitIncome,
          r.automatic,
          r.requires,
          r.effectiveTo,
          r.schedule,
          r.creditDates,
          r.supplyAUD,
          r.controlledLoad,
          r.payment,
        ])
      : null
  if (signature) {
    const found = cache.get(signature)
    if (found) return found
  }
  // Only the cash calculation uses zero. Preserve the expired dates
  // in the timeline, and withhold the current rate in displayed facts.
  const costs = recurringCosts(omitIncome ? { ...r, creditDates: 'revision' } : r, s, date, at)
  const timeline = recurringTimeline(r, costs, s, date)
  // Scheduled offers cannot use the sampled export curve. Drop thousands
  // of interval objects once their timeline and exact totals are known.
  if (r.schedule) {
    costs.summer.samples = []
    costs.winter.samples = []
  }
  const result = { costs, timeline }
  if (signature) cache.set(signature, result)
  return result
}

// A separate circuit can share the offer end. Only repeat a single
// active rate with that same end, retaining any missing supply charge.
function listedCircuit(r: Recurring, date: string, zone: Settings['zone']) {
  const rates = r.automatic?.circuits
  if (!r.automatic || !r.effectiveTo || !zone || rates?.length !== 1) return r.automatic
  const circuit = rates[0]!
  if (!circuit.through || circuit.through < date || (circuit.from && circuit.from > date))
    return r.automatic
  const end = Date.parse(r.effectiveTo)
  if (
    circuit.through !== decisionDate(end, zone) &&
    circuit.through !== decisionDate(end - 1, zone)
  )
    return r.automatic
  return { ...r.automatic, circuits: [{ ...circuit, through: null }] }
}

// Only active revisions reach evaluation. Repeat a current export
// credit through the last local day, never a past or future credit.
// Preserve the original dates in the public facts and in the catalogue.
function listedYear(r: Recurring, date: string, at: number, zone: Settings['zone']): Recurring {
  const offer = r.effectiveTo && Date.parse(r.effectiveTo) < at + comparisonDays * dayMs
  const credit = r.creditDates
  const last = Date.parse(date) + (comparisonDays - 1) * dayMs
  const extend =
    credit &&
    credit !== 'revision' &&
    credit.from <= date &&
    date <= credit.through &&
    Date.parse(credit.through) < last
  if (!offer && !extend) return r
  return {
    ...r,
    ...(offer && r.automatic && { automatic: listedCircuit(r, date, zone) }),
    effectiveTo: offer ? null : r.effectiveTo,
    creditDates: extend ? ('revision' as const) : credit,
  }
}

function evaluation(r: Revision, s: Settings, date: string, at: number, cache: Cache) {
  // A historical query cannot use evidence from the future. Older reviews remain usable.
  if (at < Date.parse(r.reviewedAt))
    return {
      status: 'review-inactive' as const,
      action: 'check-review',
      timeline: [],
      annualAUD: held('review-inactive'),
      day: null,
    }
  if (r.kind === 'shift') {
    const shift = shiftDay(r, s)
    return {
      status: 'conditional' as const,
      action: 'compare-general-use-hours',
      annualAUD: held(...shift.holds),
      shift,
      timeline: [shiftPeriod(r, shift)],
    }
  }
  if (r.kind === 'strategy') {
    const { exact, day } = evaluateStrategy(s, r.rates)
    return {
      status: 'conditional' as const,
      action: 'compare-routines',
      annualAUD: held('strategy-example'),
      exact,
      day,
      timeline: [strategyPeriod(r, day)],
    }
  }
  if (r.kind === 'dated') {
    const currentTimer = timerDay(r, s, date)
    const january = timerDay(r, s, januaryExample)
    const june = timerDay(r, s, juneExample)
    return {
      status: 'conditional' as const,
      action: 'compare-timers',
      annualAUD: held('dated-example'),
      currentTimer,
      datedExamples: { january, june },
      timeline: [
        timerPeriod('current', r, currentTimer, s),
        timerPeriod('january', r, january, s),
        timerPeriod('june', r, june, s),
      ],
    }
  }

  const priced = s.estimateAtListedRates ? listedYear(r, date, at, s.zone) : r
  const { costs, timeline } = ledger(priced, s, date, at, cache)
  const annualAUD =
    costs.annual === null
      ? held(...costs.holds)
      : { status: 'indicative' as const, value: aud(costs.annual) }
  const action = recurringAction(r)
  return {
    status: 'conditional' as const,
    action,
    annualAUD,
    annualBreakdownAUD: costs.annualBreakdownAUD,
    period: costs.period,
    timeline,
    summer: costs.summer.result,
    winter: costs.winter.result,
    plan: { facts: priced, costs },
  }
}

// Show the most specific action first when several benefits coexist.
function recurringAction(plan: Recurring) {
  if (
    plan.importHold === 'subscription' ||
    plan.automatic?.holds.includes('monthly-allowance-and-retailer-control')
  )
    return 'check-control'
  if (plan.sale || plan.schedule?.stored) return 'compare-solar-sales'
  const freePeriod = plan.schedule?.buy.periods.some(
    ({ price }) => price !== null && Number(price) === 0,
  )
  if (plan.imports?.window || freePeriod) return 'check-free-window'
  return 'compare-purchases'
}

function evaluate(r: Revision, q: Query, s: Settings, date: string, at: number, cache: Cache) {
  const permissions = access(r, s, q.circuit)
  const omitIncome = r.kind === 'recurring' && r.schedule && withoutIncome(r, s, date)
  if (omitIncome) permissions.checks.push(sumoIncome)
  const { plan, exact, ...data } = evaluation(r, s, date, at, cache)
  if (plan?.costs.assumedZeroFeedIn) {
    permissions.checks = permissions.checks.filter((check) => check !== 'export credit unresolved')
    permissions.checks.push(
      'No feed-in tariff is listed. We assume you earn 0¢/kWh for solar exports. Check the rate with the retailer.',
    )
  }
  const result = r.kind === 'recurring' && r.automatic ? structuredClone(data) : data
  if (result.status === 'review-inactive') permissions.blocks.push('review-inactive')
  if (plan?.costs.holds.has('import-limit')) permissions.blocks.push('import-limit')
  const blocked = permissions.blocks.length > 0
  const pin = r.key === q.current
  const shown = visible(r, q)
  const saved = { starred: q.starredKeys.includes(r.key), kept: q.keptKeys.includes(r.key), pin }
  const timing = r.kind === 'strategy' ? r.timing : null
  return {
    key: r.key,
    plan,
    exact,
    shown,
    blocked,
    pin,
    annual: plan?.costs.annual ?? null,
    result: {
      ...result,
      ...(plan?.costs.usageOnlyAUD !== undefined && { usageOnlyAUD: plan.costs.usageOnlyAUD }),
      ...permissions,
      ...(plan &&
        plan.facts !== r &&
        r.kind === 'recurring' && {
          projectedEnds: {
            offer: plan.facts.effectiveTo !== r.effectiveTo,
            credit: plan.facts.creditDates !== r.creditDates,
          },
        }),
      facts:
        omitIncome && r.kind === 'recurring' && r.schedule
          ? { ...r, schedule: { ...r.schedule, sell: { default: null, periods: [] } } }
          : r,
      label: r.name,
      kind: r.kind,
      timing,
      saved,
      visible: shown,
      switching: blocked || pin ? 'inspect-only' : 'check-eligibility',
    },
  }
}
type Row = ReturnType<typeof evaluate>

function reference(q: Query, rows: Row[], missing: (key: string) => string) {
  const key = q.current
  if (!key) return null
  const pin = rows.find((r) => r.pin)
  if (!pin) return { key, ...held(missing(key)) }
  if (pin.result.annualAUD.status === 'held') return { key, ...pin.result.annualAUD }
  if (q.circuit === 'yes' && !pin.plan?.facts.automatic) return { key, ...held('controlled-load') }
  // A closed or disputed plan can still be the household's current tariff.
  const conflicts = pin.result.blocks.filter(
    (b) => b !== 'closed' && b !== 'disputed' && b !== 'restricted sign-up',
  )
  if (conflicts.length) return { key, ...held(...conflicts) }
  return differencesFrom(key, pin.plan!, pin.result.annualAUD.value, q, rows)
}
function differencesFrom(
  key: string,
  plan: NonNullable<Parameters<typeof annualGap>[0]>,
  annualAUD: string,
  q: Query,
  rows: Row[],
) {
  const savingsAUD: Record<string, string> = {}
  const differences: Record<
    string,
    Extract<ReturnType<typeof annualGap>, { status: 'indicative' }>
  > = {}
  for (const row of rows) {
    if (row.pin || row.blocked) continue
    const gap = annualGap(plan, row.plan, q.closeThresholdAUD)
    if (gap.status === 'held') continue
    savingsAUD[row.key] = gap.differenceAUD
    differences[row.key] = gap
  }
  return {
    key,
    status: 'indicative' as const,
    annualAUD,
    savingsAUD,
    differences,
  }
}
function amount(r: Row, sort: Query['sort']) {
  if (sort === 'summer' || sort === 'winter') return r.plan?.costs[sort].net ?? null
  return r.annual
}
function identityOrder(a: Row, b: Row, sort: Query['sort']) {
  const x = a.result.facts
  const y = b.result.facts
  const retailer = x.endpoint.localeCompare(y.endpoint, 'en-AU')
  const name = x.name.localeCompare(y.name, 'en-AU')
  const labels = sort === 'name' ? name || retailer : retailer || name
  return labels || a.key.localeCompare(b.key, 'en-AU')
}
function order(a: Row, b: Row, sort: Query['sort'], descending = false) {
  if (sort === 'name' && descending) {
    const byName = b.result.facts.name.localeCompare(a.result.facts.name, 'en-AU')
    return byName || identityOrder(a, b, sort)
  }
  if (sort === 'name' || sort === 'retailer') return identityOrder(a, b, sort)
  const x = amount(a, sort),
    y = amount(b, sort)
  if (x === y) return identityOrder(a, b, sort)
  if (x === null) return 1
  if (y === null) return -1
  return (x < y ? -1 : 1) * (descending ? -1 : 1)
}
// The cheapest two for the year need not be the cheapest two in a season.
function seasonLeaders(rows: Row[], period: 'summer' | 'winter') {
  const [first, second] = rows.toSorted((a, b) => order(a, b, period))
  return {
    key: first?.key ?? null,
    tie: !!first && !!second && amount(first, period) === amount(second, period),
  }
}
function selectedPlans(q: Query, ranked: Row[], referencePlan: Row['plan']) {
  const pair = q.exportPair ?? ranked.slice(0, 2).map((r) => r.key)
  return pair.map((key) => {
    if (q.exportPair && key === q.current) return referencePlan
    return ranked.find((r) => r.key === key)?.plan
  })
}
function curves([a, b]: Row['plan'][], s: Settings, date: string) {
  if (!a || !b) return { status: 'held', reason: 'incomparable' }
  return {
    summer: exportCurve([a, b], 'summer', s, date),
    winter: exportCurve([a, b], 'winter', s, date),
  }
}
function householdPin(q: Query, distributor: string, rows: Row[], s: Settings, date: string) {
  const key = 'household'
  const costs = manualCosts(q.manual!, distributor, s, date, Date.parse(q.at))
  if (!costs) return { key, ...held('network-mismatch') }
  const days = {
    summer: costs.summer.result,
    winter: costs.winter.result,
    timeline: scheduleTimeline(costs, s, 'revision', householdSchedule(q.manual!)),
  }
  if (q.circuit === 'yes') return { key, ...days, ...held('controlled-load') }
  if (costs.annual === null) return { key, ...days, ...held(...costs.holds) }
  return { ...days, ...differencesFrom(key, { facts: { key }, costs }, aud(costs.annual), q, rows) }
}

// Saved versions remain inspectable after filtering. A review that
// postdates the decision takes precedence over the filter status.
function retainedChoices(query: Query, rows: Row[], missing: (key: string) => string) {
  const { starredKeys, keptKeys } = query
  const saved = new Set([...starredKeys, ...keptKeys])
  return [...saved].map((key) => {
    const row = rows.find((r) => r.key === key)
    let status = missing(key)
    if (row) status = row.shown ? 'active' : 'filtered'
    if (row?.result.status === 'review-inactive') status = 'review-inactive'
    return { key, status, starred: starredKeys.includes(key), kept: keptKeys.includes(key) }
  })
}

function selection(
  distributor: string,
  q: Query,
  rows: Row[],
  s: Settings,
  date: string,
  missing: (key: string) => string,
) {
  // Keep the pin for inspection and exact differences even outside the results.
  const retainedRows = rows.filter((row) => row.pin || row.shown)
  retainedRows.sort((a, b) => order(a, b, 'retailer'))
  const matches = retainedRows.filter((r) => r.shown)
  // Use exact costs before serialisation. The inspection list keeps its pin,
  // while the table shows only matches, including the pin at its sorted position.
  const ordered = matches.toSorted((a, b) => order(a, b, q.sort, q.descending))
  const pin = retainedRows.find((row) => row.pin)
  const display = pin ? [pin, ...ordered.filter((row) => !row.pin)] : ordered

  // Suggestions exclude the pin. A comparable pin may still win on cost.
  const eligible = matches.filter((r) => !r.blocked && !r.pin)
  // A separate circuit has no annual consumption estimate.
  const comparable = matches.filter((row) => {
    if (q.circuit === 'yes' && !row.plan?.facts.automatic) return false
    return row.annual !== null && !row.blocked
  })
  const keys = (list: Row[]) => list.map((r) => r.key)
  const ranked = comparable.toSorted((a, b) => order(a, b, 'annual'))
  const summer = seasonLeaders(comparable, 'summer')
  const winter = seasonLeaders(comparable, 'winter')

  const current = q.manual
    ? householdPin(q, distributor, retainedRows, s, date)
    : reference(q, retainedRows, missing)
  const referencePlan = current?.status === 'indicative' ? pin?.plan : undefined
  const selected = selectedPlans(q, ranked, referencePlan)
  const change = eveningChange(
    ranked.map((row) => row.plan!),
    s,
    date,
    Date.parse(q.at),
    q.closeThresholdAUD,
  )

  return {
    reference: current,
    filters: {
      retained: retainedChoices(q, rows, missing),
      byKey: Object.fromEntries(
        rows.map((r) => [r.key, { vppParticipation: r.result.facts.vpp, visible: r.shown }]),
      ),
    },
    recommendations: { suggestedKeys: keys(eligible) },
    comparison: {
      displayKeys: keys(display),
      matchingKeys: keys(ordered),
      dailyOrder: dailyOrder(
        matches.flatMap(({ key, result, exact }) => {
          if (!exact || result.blocks.some((b) => b !== 'example-only')) return []
          return [{ key, exact }]
        }),
      ),
      comparableKeys: keys(ranked),
      closeThresholdAUD: q.closeThresholdAUD,
      ...(change && { eveningChange: change }),
      leadingPair: annualGap(ranked[0]?.plan, ranked[1]?.plan, q.closeThresholdAUD),
      selectedPair: annualGap(selected[0], selected[1], q.closeThresholdAUD),
      annualPick: ranked[0]?.key ?? null,
      summerPick: summer.key,
      summerTie: summer.tie,
      winterPick: winter.key,
      winterTie: winter.tie,
    },
    explanations: {
      tracks: ['buy', ...(s.battery ? ['charge'] : []), ...(s.solar ? ['sell'] : [])],
    },
    crossovers: curves(selected, s, date),
  }
}
function local(p: Projection, q: Query, localRows: Revision[], caches: Map<string, Cache>) {
  const at = Date.parse(q.at)
  const code = q.home.postcode
  const site = p.sites.find((s) => s.postcode === code)
  const settings = assumptions(q, site)
  const date = site ? decisionDate(at, site.zone) : ''
  const revisions = structuredClone(localRows)
  const effective = (r: Pick<Revision, 'effectiveFrom' | 'effectiveTo'>) =>
    Date.parse(r.effectiveFrom) <= at && (!r.effectiveTo || at < Date.parse(r.effectiveTo))

  const active = revisions.filter(effective)
  const listings = p.listings?.flatMap((g) =>
    g.postcodes.includes(code) ? g.offers.filter(effective).map((r) => ({ ...r })) : [],
  )
  const { postcode, ...inputs } = settings
  const signature = JSON.stringify([at, inputs])
  const cache: Cache = caches.get(signature) ?? new Map()
  if (!caches.has(signature)) {
    if (caches.size >= 4) caches.clear()
    caches.set(signature, cache)
  }
  const rows = active.map((r) => evaluate(r, q, settings, date, at, cache))

  function missing(key: string) {
    if (revisions.some((r) => r.key === key)) return 'outside-effective-dates'
    const notice = p.notices.find((n) => n.postcode === code && n.key === key)
    if (notice) return notice.reason
    return revisions.length ? 'missing-revision' : 'no-reviewed-plans'
  }
  const lookup = q.lookup
  const versions = Object.fromEntries(rows.map((r) => [r.key, r.result]))
  return {
    ...(listings && { listings }),
    ...(site?.gaps && { gaps: [...site.gaps] }),
    coverage: active.length
      ? {
          reviewed: active.length,
          listed: active.length + (listings?.length ?? 0),
          priced: rows.filter((row) => row.annual !== null).length,
        }
      : ('no-reviewed-plans' as const),
    assumptions: settings,
    versions,
    lookup: lookup
      ? active
          .filter(
            (r) =>
              r.planId === lookup.planId && (!lookup.endpoint || lookup.endpoint === r.endpoint),
          )
          .map((r) => r.key)
      : null,
    ...selection(p.distributor, q, rows, settings, date, missing),
  }
}

// Keep references and local keys only. Materialise the requested rows
// on each visit, so no edit can mutate a neighbour's rate or conditions.
async function indexRows(p: Projection) {
  const areas = sharedAreas(p)
  const rows = new Map<string, { row: Revision; key: string }[]>()
  function add(postcode: string, row: Revision, key: string) {
    const local = rows.get(postcode) ?? []
    local.push({ row, key })
    rows.set(postcode, local)
  }
  for (const row of p.rows) {
    add(row.postcode, row, row.key)
    const codes = areas.get(row.key) ?? []
    for (let i = 0; i < codes.length; i += 512) {
      await Promise.all(
        codes
          .slice(i, i + 512)
          .map(async (code) => add(code, row, await sha256Of(keyInput(row, code)))),
      )
    }
  }
  return (postcode: string) =>
    (rows.get(postcode) ?? []).map(({ row, key }) => ({ ...row, key, postcode }))
}

// The worker has a preparation step. Derive keys for just the requested
// postcode from the validated projection, even on an offline move.
function localIndex(p: Projection) {
  const areas = sharedAreas(p)
  const rows = new Map<string, Revision[]>()
  async function prepare(code: string) {
    if (rows.has(code)) return
    const local = p.rows.filter(
      (row) => row.postcode === code || areas.get(row.key)?.includes(code),
    )
    const prepared = await Promise.all(
      local.map(async (row) => {
        if (row.postcode === code) return row
        return { ...row, postcode: code, key: await sha256Of(keyInput(row, code)) }
      }),
    )
    if (rows.size >= 4) rows.clear()
    rows.set(code, prepared)
  }
  return {
    prepare,
    get: (postcode: string) => {
      const result = rows.get(postcode)
      if (!result) throw Error('Prepare the local comparison first')
      return result
    },
  }
}

/** Install only validated bytes and rerun the local comparison on every edit.
 * Lazy worker sessions must await prepare(postcode) before comparison.
 * Results cannot mutate subsequent calls or reveal other postcodes' source ages. */
export async function openRegion(source: unknown, raw: string, lazy = false) {
  const { index, projection, sha256 } = await verifiedRegion(source, raw)
  const pending = lazy ? localIndex(projection) : null
  const rowsFor = pending?.get ?? (await indexRows(projection))
  const caches = new Map<string, Cache>()
  const compare = (input: HomeRequest, choice?: string) => {
    const q = request.parse(input)
    const route = routeFor(index, q.home.postcode, choice)
    if (route.status !== 'available' || route.sha256 !== sha256)
      throw Error('Choose the matching network file')
    const at = Date.parse(q.at)
    const localRows = rowsFor(q.home.postcode)
    const sources = Object.fromEntries(
      localRows.map((r) => [r.key, sourceAge(r.observedAt, at, r.failed)]),
    )
    return {
      sha256,
      distributor: route.distributor,
      sources,
      comparison: local(projection, q, localRows, caches),
    }
  }
  return Object.assign(compare, { prepare: pending?.prepare })
}
