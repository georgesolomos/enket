import { missingUnit, zero, type Band } from '../interpret/bands.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import {
  catalogue,
  subscription,
  seasonalTimer,
  easyEV,
  linkedSale,
  flowSale,
  release,
  fixedSingleRate,
  flatPurchases,
  price,
  type Version,
  type SeasonalVersion,
  type Quote,
  type Four4freeTerms,
} from '../home/catalogue.ts'
import { aglStandingTerms } from './agl-standing.ts'
import { flowSaleTerms } from './flow-sale.ts'
import { linkedTerms } from './linked.ts'
import { easyEVTerms } from './easyev.ts'
import { evMaxTerms } from './evmax.ts'
import { subscriptionTerms } from './subscription.ts'
import { timerTerms } from './timer.ts'
import { dailyProfile } from '../home/pilot-daily.ts'
import { dailyTerms } from './daily.ts'
import { radianTerms } from './radian.ts'
import { originTerms } from './origin.ts'
import { dodoTerms } from './dodo.ts'
import { solarMaxTerms } from './solarmax.ts'
import { adjustedTerms, type AccessReview } from './adjusted.ts'
import type { EveningOrder } from './windows.ts'
import { four4freeTerms } from './four4free.ts'
import { zeroheroTerms } from './zerohero.ts'
import { canonical, hash } from './store.ts'
import {
  observe,
  resolveCredits,
  sameScope,
  type Capture,
  type CreditCorrection,
  type Observation,
  type Scope,
} from './credits.ts'

// Reviewed pilot membership and an explicit what-if limit. Never group by title
// or infer an allowance from a zero rate with no volume.
export type Selection = {
  scope: Scope
  // Keep the reviewed digest independent of the new capture so changed terms cannot approve
  // themselves.
  solarSharerSha256?: string
  fixedPriceSha256?: string
  excessBand?: 'Solar Soak'
  primaryLoadSha256?: string
  conflictingHoursSha256?: string
  marketTermsSha256?: string
  subscriptionSha256?: string
  accessReview?: AccessReview
  family: Version['family']
  eveningOrder?: EveningOrder
  signupNote?: Four4freeTerms['signupNote']
  controlledLoad: boolean
  fairUseExampleKWh: 24 | null
}

function dailyRate(band: Band) {
  if (band.period !== 'P1D' || band.rates.length !== 1) return null
  const [rate] = band.rates
  if (!rate || rate.volume !== undefined || !price.safeParse(rate.unitPrice).success) return null
  return rate
}

/** Accept only whole-hour EME windows with an inclusive final minute every day. */
function hourlyPrices(bands: Band[]) {
  const hours = new Map<number, string>()
  for (const band of bands) {
    const rate = dailyRate(band)
    if (!band.windows || !rate) return null
    for (const window of band.windows) {
      const start = Number(window.startTime.slice(0, 2)),
        end = Number(window.endTime.slice(0, 2)) + 1
      if (
        new Set(window.days).size !== 7 ||
        !window.startTime.endsWith(':00') ||
        !window.endTime.endsWith(':59') ||
        end <= start
      )
        return null
      for (let hour = start; hour < end; hour++) {
        if (hours.has(hour)) return null
        hours.set(hour, rate.unitPrice)
      }
    }
  }
  return hours
}

// OVO Free 4, audit/sapn/README.md. These are the observed whole
// hours. The import adapter checks the price at every hour of the day.
function free4Band(hour: number) {
  if (hour < 6) return 'midnightTo6'
  if (hour === 10 || hour === 15) return 'shoulder'
  if (hour >= 11 && hour < 15) return 'midday'
  return 'peak'
}

function purchases(
  observation: Observation,
  family: 'free4' | 'anytime',
  { basis, bands, issues }: Interpretation['imports'],
): ReturnType<typeof flatPurchases> | null {
  const contract = observation.detail.electricityContract
  const [period] = contract.tariffPeriod
  if (
    contract['timeZone'] !== 'LOCAL' ||
    contract.tariffPeriod.length !== 1 ||
    !period ||
    period['startDate'] !== '07-01' ||
    period['endDate'] !== '06-30' ||
    period['demandCharges'] !== undefined
  )
    return null
  if (basis !== 'published') return null
  if (family === 'anytime') {
    const [band] = bands
    // The historical flat example explicitly labels its assumed kWh unit.
    if (issues.some((issue) => issue.reason !== missingUnit)) return null
    if (bands.length !== 1 || !band || band.windows) return null
    const rate = dailyRate(band)
    return rate ? flatPurchases(rate.unitPrice, rate.measureUnit ?? 'assumed-KWH') : null
  }
  if (issues.length) return null
  const hours = hourlyPrices(bands)
  if (!hours) return null
  return free4Prices(hours)
}

function free4Prices(hours: Map<number, string>): ReturnType<typeof flatPurchases> | null {
  const midnightTo6 = hours.get(0),
    peak = hours.get(6),
    shoulder = hours.get(10),
    midday = hours.get(11)
  if (
    !midnightTo6 ||
    !peak ||
    !shoulder ||
    !midday ||
    !zero(midday) ||
    [midnightTo6, peak, shoulder].some(zero)
  )
    return null
  const rates = { midnightTo6, peak, shoulder, midday }
  for (let hour = 0; hour < 24; hour++) {
    if (hours.get(hour) !== rates[free4Band(hour)]) return null
  }
  return { ...rates, unit: 'KWH' }
}

type Family = Selection['family']

function productKind(family: Family, scope: Scope) {
  const daily = family === 'daily-24kWh'
  const sale = family === 'flow-sale'
  const linked = family === 'linked-sale'
  const timer = family === 'seasonal-timer'
  const marketDaily = daily && dailyProfile(scope)?.offerType === 'MARKET'
  const adjusted = family === 'flow-4free' || family === 'happy-hour'
  return { daily, sale, linked, timer, marketDaily, adjusted }
}

type ProductKind = ReturnType<typeof productKind>

// Radian uses a different brand from its endpoint. Several retailers also
// have independently reviewed daily or linked variants under the same brand.
function matchesBrand(
  { detail, scope }: Observation,
  family: Family,
  { daily, linked }: ProductKind,
) {
  const { brand } = detail
  const radian = family === 'radian'
  if (radian !== (scope.endpoint === 'radian')) return false
  const expectedBrand = radian ? 'io-energy' : scope.endpoint
  if (brand !== expectedBrand) return false

  if (!daily && !linked) {
    if ((brand === 'origin') !== (family === 'origin')) return false
    if ((brand === 'agl') !== (family === 'agl-standing')) return false
  }
  if ((brand === 'dodo') !== (family === 'dodo')) return false
  const covauProduct = family === 'solarmax' || family === 'evmax'
  if (!daily && (brand === 'covau') !== covauProduct) return false
  return daily || brand !== 'amber'
}

function matchesPricing(detail: Observation['detail'], selection: Selection, kind: ProductKind) {
  const { family, controlledLoad, fairUseExampleKWh } = selection
  const flat = fixedSingleRate(family)
  // The daily family contains both market and standing revisions.
  const dailyStanding = kind.daily && !kind.marketDaily
  const standing = flat || kind.timer || family === 'dodo' || dailyStanding
  if (detail['type'] !== (standing ? 'STANDING' : 'MARKET')) return false
  if (kind.adjusted || kind.sale) {
    return !controlledLoad && fairUseExampleKWh === null
  }

  if (!kind.daily) {
    if (detail.brand === 'flow-power') return false
    const globird = family === 'zerohero' || family === 'four4free' || family === 'easyev'
    if ((detail.brand === 'globird') !== globird) return false
  }
  const timed = controlledLoad ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE'
  const expectedModel = flat ? 'SINGLE_RATE' : timed
  return detail.electricityContract['pricingModel'] === expectedModel
}

function checkReviews(selection: Selection, kind: ProductKind) {
  const { family, scope } = selection
  const { daily, marketDaily, linked, sale, adjusted, timer } = kind
  // Reject unrelated evidence before examining the supplied prices.
  // Access reviews concern equipment. Market evidence covers the
  // selected revision's terms and cannot stand in for a clock review.
  const acceptsAccessReview = adjusted || sale || daily
  if (!acceptsAccessReview && selection.accessReview) throw Error('Unexpected access review')
  if (selection.excessBand !== undefined && !daily) {
    throw Error('Unexpected excess band review')
  }

  const lumoDaily = daily && scope.endpoint === 'lumo'
  if (selection.primaryLoadSha256 !== undefined && !lumoDaily)
    throw Error('Unexpected primary load review')

  const acceptsMarketReview = marketDaily || linked || sale || family === 'easyev'
  if (!acceptsMarketReview && selection.marketTermsSha256 !== undefined)
    throw Error('Unexpected market review')
  if (selection.conflictingHoursSha256 !== undefined && !marketDaily && !timer)
    throw Error('Unexpected hours review')

  if (selection.subscriptionSha256 !== undefined) {
    if (family !== 'managed-subscription') throw Error('Unexpected subscription review')
  }
}

function reviewedIdentity(observation: Observation, selection: Selection, kind: ProductKind) {
  const { detail, scope } = observation
  if (
    !sameScope(scope, selection.scope) ||
    (!kind.daily && selection.fixedPriceSha256 !== undefined) ||
    !matchesBrand(observation, selection.family, kind) ||
    detail.customerType !== 'RESIDENTIAL' ||
    detail.fuelType !== 'ELECTRICITY' ||
    !matchesPricing(detail, selection, kind)
  )
    throw Error('Unreviewed product or revision')
  checkReviews(selection, kind)
  const contract = detail.electricityContract
  const { controlledLoad } = selection
  const circuit = contract['controlledLoad']
  // Even an empty circuit array differs from an absent declaration.
  const matchesCircuit = controlledLoad
    ? Array.isArray(circuit) && circuit.length > 0
    : circuit === undefined
  if (!matchesCircuit) throw Error('Check circuit scope')

  const [period] = contract.tariffPeriod
  const supplyAUD =
    contract.tariffPeriod.length === 1 && period?.['dailySupplyChargeType'] === 'SINGLE'
      ? (price.safeParse(period['dailySupplyCharge']).data ?? null)
      : null
  const { endpoint, planId, lastUpdated } = scope
  return {
    key: hash(canonical([scope, observation.sha256])),
    endpoint,
    planId,
    lastUpdated,
    ...observation.availability,
    supplyAUD,
  }
}

type Projection = {
  identity: ReturnType<typeof reviewedIdentity>
  observation: Observation
  selection: Selection
  active: readonly CreditCorrection[]
}

function projectDated({ identity, observation, selection, active }: Projection): Version {
  const { family, controlledLoad, fairUseExampleKWh } = selection
  const daily = family === 'daily-24kWh'
  if (
    fairUseExampleKWh !== null ||
    selection.eveningOrder !== undefined ||
    (!daily && selection.solarSharerSha256 !== undefined)
  )
    throw Error('Unexpected dated window assumptions')
  if (family === 'seasonal-timer')
    return seasonalTimer.parse({
      ...identity,
      ...timerTerms(observation, controlledLoad, selection.conflictingHoursSha256),
      ...resolveCredits(observation, active),
      family,
      controlledLoad,
      fairUseExampleKWh,
      purchases: null,
    })
  if (family === 'linked-sale')
    return linkedSale.parse({
      ...identity,
      ...linkedTerms(observation, selection.marketTermsSha256),
      family,
      controlledLoad,
      fairUseExampleKWh,
      purchases: null,
      government: [],
    })
  if (family === 'easyev')
    return easyEV.parse({
      ...identity,
      ...easyEVTerms(observation, controlledLoad, selection.marketTermsSha256),
      family,
      controlledLoad,
      fairUseExampleKWh,
      purchases: null,
      government: [],
    })
  if (family === 'evmax') {
    if (controlledLoad) throw Error('Unexpected EVMax circuit')
    return { ...identity, ...evMaxTerms(observation) }
  }
  const terms = daily
    ? dailyTerms(observation, controlledLoad, selection)
    : radianTerms(observation.detail, controlledLoad)
  const credits = resolveCredits(observation, active)
  if ('fixedOffer' in terms) {
    // fixedOffer verifies the exact standing digest and its single undated zero
    // credit independently of the general wholesale brand screen.
    credits.retailer = terms.fixedOffer
      ? { basis: 'listed', audPerKWh: '0.00', applies: null }
      : { basis: 'unresolved', reason: 'unsupported-retailer' }
  }
  return {
    ...identity,
    ...terms,
    purchases: null,
    fairUseExampleKWh,
    ...credits,
  }
}

function projectRecurring(
  { identity, observation, selection, active }: Projection,
  family: Exclude<SeasonalVersion['family'], 'four4free'>,
): Version {
  const { controlledLoad, fairUseExampleKWh } = selection
  const detail = observation.detail
  const extraAssumptions = fairUseExampleKWh !== null || selection.eveningOrder !== undefined
  if (family === 'origin') {
    if (extraAssumptions) throw Error('Unexpected Origin assumptions')
    return { ...identity, endpoint: 'origin', ...originTerms(detail, controlledLoad) }
  }
  if (family === 'agl-standing') {
    if (controlledLoad || extraAssumptions) throw Error('Unexpected AGL Standing Offer assumptions')
    return { ...identity, ...aglStandingTerms(observation, active) }
  }
  if (family === 'dodo') {
    if (extraAssumptions) throw Error('Unexpected Dodo assumptions')
    return {
      ...identity,
      endpoint: 'dodo',
      ...dodoTerms(observation, controlledLoad, active, selection.solarSharerSha256),
    }
  }
  if (family === 'solarmax') {
    if (controlledLoad || fairUseExampleKWh !== null) throw Error('Unexpected SolarMax assumptions')
    return { ...identity, ...solarMaxTerms(detail, selection.eveningOrder ?? null) }
  }
  if (family === 'zerohero') {
    if (extraAssumptions) throw Error('Unexpected ZEROHERO assumptions')
    return { ...identity, ...zeroheroTerms(detail, controlledLoad) }
  }
  if (family === 'flow-4free' || family === 'happy-hour')
    return {
      ...identity,
      ...adjustedTerms(detail, family, selection.eveningOrder ?? null, selection.accessReview),
    }
  const terms = interpret(detail)
  return {
    ...identity,
    family,
    controlledLoad,
    fairUseExampleKWh,
    vpp: { participation: terms.vpp.participation },
    purchases: purchases(observation, family, terms.imports),
    ...resolveCredits(observation, active, terms.exports),
  }
}

function project(
  observation: Observation,
  selection: Selection,
  active: readonly CreditCorrection[],
): Version {
  const { family, controlledLoad, fairUseExampleKWh } = selection
  const kind = productKind(family, observation.scope)
  const identity = reviewedIdentity(observation, selection, kind)
  const projection = { identity, observation, selection, active }

  if (family === 'four4free') {
    if (fairUseExampleKWh !== null) throw Error('Unexpected FOUR4FREE assumptions')
    return {
      ...identity,
      ...four4freeTerms(
        observation.detail,
        controlledLoad,
        selection.eveningOrder ?? null,
        selection.signupNote ?? null,
      ),
    }
  }

  // FOUR4FREE alone can carry a sign-up note. Check before routing
  // other products so the rejection reason stays specific.
  if (selection.signupNote !== undefined) throw Error('Unexpected sign-up note')
  if (family === 'flow-sale') {
    if (selection.solarSharerSha256 !== undefined) throw Error('Unexpected standing review')
    return flowSale.parse({
      ...identity,
      ...flowSaleTerms(observation, selection),
      family,
      controlledLoad,
      fairUseExampleKWh,
      purchases: null,
      government: [],
    })
  }
  if (family === 'managed-subscription') {
    if (
      fairUseExampleKWh !== null ||
      selection.eveningOrder !== undefined ||
      selection.solarSharerSha256 !== undefined
    )
      throw Error('Unexpected subscription assumptions')
    return subscription.parse({
      ...identity,
      ...subscriptionTerms(observation, controlledLoad, selection.subscriptionSha256),
      fairUseExampleKWh,
      ...resolveCredits(observation, active),
    })
  }
  switch (family) {
    case 'radian':
    case 'daily-24kWh':
    case 'seasonal-timer':
    case 'linked-sale':
    case 'evmax':
    case 'easyev':
      return projectDated(projection)
    default:
      return projectRecurring(projection, family)
  }
}

/**
 * Build a pilot catalogue from exact captures and private review decisions.
 * Keep the supplementary quote separate and omit raw evidence from the result.
 * @throws On overlapping corrections, incompatible revisions or invalid terms.
 */
export function buildCatalogue(
  observedAt: string,
  inputs: readonly { capture: Capture; selection: Selection }[],
  active: readonly CreditCorrection[],
  quote: Quote | null = null,
) {
  const targets: Scope[] = []
  for (const decision of active) {
    for (const target of decision.targets) {
      if (targets.some((t) => sameScope(t, target)))
        throw Error('Overlapping retailer credit decisions')
      targets.push(target)
    }
  }
  const area = { postcode: '5000', distributor: 'SA Power Networks' }
  const versions = inputs.map(({ capture, selection }) =>
    project(observe(capture, area), selection, active),
  )
  const content = {
    schema: release.schema,
    rulesId: release.rulesId,
    ...area,
    observedAt,
    versions,
    quote,
  }
  return catalogue.parse({ ...content, catalogueId: hash(canonical(content)) })
}
