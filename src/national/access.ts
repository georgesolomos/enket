import { rate } from './day.ts'
import type { Query, Settings } from './request.ts'
import type { Revision } from './terms.ts'

/** A required action remains compulsory even if the filter isn't displayed. */
export function compulsory(term: Revision['vpp']) {
  return term === 'required' || term === 'assumed-required'
}

function impossibleRequirement(item: Revision['requires'][number], home: Settings) {
  if (item === 'solar') return !home.solar
  if (item === 'battery') return !home.battery
  if (item === 'no-solar') return home.solar
  const protectedCapacity = home.reserveKWh >= home.usableKWh
  if (!home.battery || home.inverterKW === 0 || protectedCapacity) return true
  if (item === 'grid-charging') return home.importLimitKW === 0
  // Stored sales alone say nothing about the contractual source of energy.
  return home.exportLimitKW === 0
}

/** Required actions the resolved equipment cannot support, independent of consent. */
export function equipmentExclusions(r: Pick<Revision, 'requires'>, home: Settings) {
  return r.requires.filter((item) => impossibleRequirement(item, home))
}

/** Distinguish a refusal from an unanswered question or a missing permission. */
export function access(r: Revision, home: Settings, circuit: Query['circuit']) {
  const checks = [...r.checks]
  const ownerQuestions: string[] = []
  const ownerConflicts: string[] = []
  for (const item of ['vpp', 'retailerControl'] as const) {
    if (!compulsory(r[item])) continue
    if (home[item] === 'ask') ownerQuestions.push(item)
    if (home[item] === 'decline') ownerConflicts.push(item)
  }
  for (const field of ['gridCharging', 'storedSales'] as const) {
    const action = field === 'gridCharging' ? 'grid-charging' : 'stored-sales'
    if (!r.requires.includes(action)) continue
    if (home[field] === 'ask') ownerQuestions.push(field)
    if (home[field] === 'decline') ownerConflicts.push(field)
  }
  const exclusions = equipmentExclusions(r, home)
  if (r.enrolment === 'closed') checks.push('closed-to-new-customers')
  if (r.enrolment === 'disputed') checks.push('enrolment-disputed')
  if (r.controlledLoad) checks.push('controlled-load')
  const blocks = [...ownerConflicts, ...exclusions]
  if (r.enrolment !== 'conditional') blocks.push(r.enrolment)
  if (circuit !== 'unsure' && (circuit === 'yes') !== r.controlledLoad)
    blocks.push('circuit-mismatch')
  if (r.kind !== 'recurring' || r.importHold === 'subscription') blocks.push('example-only')
  return {
    checks,
    ownerQuestions,
    ownerConflicts,
    exclusions,
    blocks,
    eligibility: exclusions.length ? 'excluded' : 'needs-confirmation',
    gridPermission: 'unknown',
    storedExportPermission: 'unknown',
    directExportPermission: 'unknown',
    retailerControlPermission: 'unknown',
    rewardEligibility: 'unknown',
  }
}

/** Display filters do not determine eligibility, vetoes or the reference. */
export function visible(r: Revision, q: Query) {
  if (q.usage !== 'any' && usage(r) !== q.usage) return false
  if (q.shortlistOnly && !q.starredKeys.includes(r.key)) return false
  if (q.noVppOnly && (compulsory(r.vpp) || compulsory(r.retailerControl))) return false
  if (q.eveningBoostOnly && !eveningBoost(r)) return false
  if (q.freeHoursOnly && !freeHours(r)) return false
  const name = [r.name, r.planId, r.endpoint].join(' ').toLowerCase()
  return name.includes(q.search.trim().toLowerCase())
}
function usage(r: Revision) {
  if (r.kind === 'strategy' && r.rates) return r.timing === 'time-of-use' ? 'timed' : 'single'
  if (r.kind !== 'recurring') return null
  if (r.schedule) {
    const { periods, default: ordinary } = r.schedule.buy
    if (
      periods.some(
        (p) =>
          p.price !== null &&
          (ordinary === null ||
            rate(p.price) !== rate(ordinary) ||
            (p.allowance && p.allowance !== 'uncapped')),
      )
    )
      return 'timed'
    return ordinary === null || periods.some((p) => p.price === null) ? null : 'single'
  }
  if (!r.imports) return null
  const { midday, peak, night } = r.imports
  return rate(midday) === rate(peak) && rate(night) === rate(peak) ? 'single' : 'timed'
}
function freeHours(r: Revision) {
  if (r.kind === 'dated') return r.basis !== 'disputed'
  if (r.kind !== 'recurring') return false
  return (
    !!r.imports?.window ||
    !!r.schedule?.buy.periods.some((p) => p.price !== null && rate(p.price) === 0n)
  )
}
function eveningBoost(r: Revision) {
  if (r.kind !== 'recurring') return false
  if (r.sale) return true
  if (!r.schedule) return false
  const { stored, sell } = r.schedule
  return [stored, sell].some((t) =>
    t?.periods.some(
      (p) =>
        p.price !== null &&
        sell.default !== null &&
        rate(p.price) > rate(sell.default) &&
        (p.until > '16:00' || p.until < p.from),
    ),
  )
}
