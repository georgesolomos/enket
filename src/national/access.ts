import { retailBrand } from './terms.ts'
import { rate } from './day.ts'
import type { Query, Settings } from './request.ts'
import type { Revision, SignUp } from './terms.ts'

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

function needsConfirmation(term: SignUp, home: Settings) {
  if (term === 'solar and battery') return !home.solar || !home.battery
  // Connection is optional. A sign-up checkbox still needs confirmation.
  if (term === 'VPP consent') return home.vpp === 'decline'
  if (term === 'Seniors Card') return !home.includeOffers.seniors
  if (term === 'electric vehicle') return !home.includeOffers.ev
  return true
}

function ownerAnswers(r: Revision, home: Settings) {
  const ownerQuestions: string[] = []
  const ownerConflicts: string[] = []
  // Preserve the order of questions and refusals across both sources.
  function askOwner(item: 'vpp' | 'retailerControl' | 'gridCharging' | 'storedSales') {
    if (home[item] === 'ask') ownerQuestions.push(item)
    if (home[item] === 'decline') ownerConflicts.push(item)
  }
  for (const item of ['vpp', 'retailerControl'] as const) {
    if (compulsory(r[item]) || (item === 'vpp' && r.signUp?.includes('VPP consent'))) askOwner(item)
  }
  if (r.requires.includes('grid-charging')) askOwner('gridCharging')
  if (r.requires.includes('stored-sales')) askOwner('storedSales')

  return { ownerQuestions, ownerConflicts }
}

/** Distinguish a refusal from an unanswered question or a missing permission. */
export function access(r: Revision, home: Settings, circuit: Query['circuit']) {
  const checks = [...r.checks]
  const { ownerQuestions, ownerConflicts } = ownerAnswers(r, home)
  const exclusions = equipmentExclusions(r, home)
  if (r.enrolment === 'closed') checks.push('closed-to-new-customers')
  if (r.enrolment === 'disputed') checks.push('enrolment-disputed')
  if (r.controlledLoad) checks.push('controlled-load')

  const blocks = [...ownerConflicts, ...exclusions]
  if (r.signUp?.some((term) => needsConfirmation(term, home))) blocks.push('restricted sign-up')
  if (r.enrolment !== 'conditional') blocks.push(r.enrolment)
  if (circuit !== 'unsure' && (circuit === 'yes') !== r.controlledLoad)
    blocks.push('circuit-mismatch')
  const exampleOnly = r.kind !== 'recurring' || r.importHold === 'subscription'
  if (exampleOnly) blocks.push('example-only')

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
  if (q.hiddenRetailers.includes(retailBrand(r))) return false
  if (q.usage !== 'any' && usage(r) !== q.usage) return false
  if (q.shortlistOnly && !q.starredKeys.includes(r.key)) return false
  if (q.noVppOnly && (compulsory(r.vpp) || compulsory(r.retailerControl))) return false
  if (q.eveningBoostOnly && !eveningBoost(r)) return false
  if (q.freeHoursOnly && !freeHours(r)) return false
  const name = [r.name, r.planId, r.endpoint].join(' ').toLowerCase()
  return name.includes(q.search.trim().toLowerCase())
}
function usage(r: Revision) {
  if (r.kind === 'strategy' && r.rates) {
    return r.timing === 'time-of-use' ? 'timed' : 'single'
  }
  if (r.kind !== 'recurring') return null
  // Match the Buy label even if equal TOU prices collapse into one band
  // or a single tariff has a daily volume step.
  if (r.pricingModel === 'SINGLE_RATE') return 'single'
  if (r.pricingModel === 'TIME_OF_USE') return 'timed'
  if (r.schedule) {
    const { periods, default: ordinary } = r.schedule.buy
    // One confirmed exception establishes timed pricing. A single rate
    // needs complete prices, even where all known values are equal.
    if (periods.length && periods.every((p) => p.from === '00:00' && p.until === '24:00'))
      return periods.every((p) => p.price !== null && p.days === 'daily' && !p.season)
        ? 'single'
        : null
    const varies = periods.some(({ price, allowance }) => {
      if (price === null) return false
      if (ordinary === null || rate(price) !== rate(ordinary)) return true
      return !!allowance && allowance !== 'uncapped'
    })
    if (varies) return 'timed'
    if (ordinary === null || periods.some((p) => p.price === null)) return null
    return 'single'
  }
  if (!r.imports) return null
  const { midday, peak, night } = r.imports
  const peakRate = rate(peak)
  const flat = rate(midday) === peakRate && rate(night) === peakRate
  return flat ? 'single' : 'timed'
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
  if (sell.default === null) return false
  const ordinary = rate(sell.default)
  return [stored, sell].some((track) =>
    track?.periods.some(({ price, from, until }) => {
      // A window crossing midnight can include the evening too.
      const includesEvening = until > '16:00' || until < from
      return includesEvening && price !== null && rate(price) > ordinary
    }),
  )
}
