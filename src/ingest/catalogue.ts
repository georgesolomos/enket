import { extract, zero } from '../interpret/bands.ts'
import {
  catalogue,
  subscription,
  seasonalTimer,
  easyEV,
  linkedSale,
  flowSale,
  release,
  flatPurchases,
  price,
  type Version,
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
import { dailyProfile } from '../home/daily.ts'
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
  // Trusted private review pins, independent of a newly observed digest.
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

function purchases(
  o: Observation,
  family: 'free4' | 'anytime',
): ReturnType<typeof flatPurchases> | null {
  const c = o.detail.electricityContract
  const [period] = c.tariffPeriod
  if (
    c['timeZone'] !== 'LOCAL' ||
    c.tariffPeriod.length !== 1 ||
    !period ||
    period['startDate'] !== '07-01' ||
    period['endDate'] !== '06-30' ||
    period['demandCharges'] !== undefined
  )
    return null
  const { bands, issues } = extract(c, 'import')
  const flat = family === 'anytime'
  if (flat) {
    const [band] = bands
    const rate = band?.rates[0]
    if (
      bands.length !== 1 ||
      !band ||
      band.windows ||
      band.period !== 'P1D' ||
      band.rates.length !== 1 ||
      !rate ||
      rate.volume !== undefined ||
      !price.safeParse(rate.unitPrice).success
    )
      return null
    return flatPurchases(rate.unitPrice, rate.measureUnit ?? 'assumed-KWH')
  }
  if (issues.length) return null
  // Accept only whole-hour EME windows (inclusive final minute) every day.
  const hours = new Map<number, string>()
  for (const b of bands) {
    const [rate] = b.rates
    if (
      !b.windows ||
      b.period !== 'P1D' ||
      b.rates.length !== 1 ||
      !rate ||
      rate.volume !== undefined ||
      !price.safeParse(rate.unitPrice).success
    )
      return null
    for (const w of b.windows) {
      const start = Number(w.startTime.slice(0, 2)),
        end = Number(w.endTime.slice(0, 2)) + 1
      if (
        new Set(w.days).size !== 7 ||
        !w.startTime.endsWith(':00') ||
        !w.endTime.endsWith(':59') ||
        end <= start
      )
        return null
      for (let h = start; h < end; h++) {
        if (hours.has(h)) return null
        hours.set(h, rate.unitPrice)
      }
    }
  }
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
  for (let h = 0; h < 24; h++) {
    const expected =
      h < 6 ? midnightTo6 : h === 10 || h === 15 ? shoulder : h >= 11 && h < 15 ? midday : peak
    if (hours.get(h) !== expected) return null
  }
  return { midnightTo6, peak, shoulder, midday, unit: 'KWH' }
}

function project(o: Observation, s: Selection, active: readonly CreditCorrection[]): Version {
  const { detail: d, scope } = o
  const c = d.electricityContract
  const { family, controlledLoad, fairUseExampleKWh } = s
  const daily = family === 'daily-24kWh'
  const sale = family === 'flow-sale'
  const linked = family === 'linked-sale'
  const timer = family === 'seasonal-timer'
  const marketDaily = daily && dailyProfile(scope)?.offerType === 'MARKET'
  const adjusted = family === 'flow-4free' || family === 'happy-hour'
  const flat = family === 'anytime' || family === 'agl-standing'
  const model = flat ? 'SINGLE_RATE' : controlledLoad ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE'
  if (
    !sameScope(scope, s.scope) ||
    (!daily && (d.brand === 'amber' || s.fixedPriceSha256 !== undefined)) ||
    (scope.endpoint === 'radian') !== (family === 'radian') ||
    d.brand !== (family === 'radian' ? 'io-energy' : scope.endpoint) ||
    (!daily && !linked && (d.brand === 'origin') !== (family === 'origin')) ||
    (!daily && !linked && (d.brand === 'agl') !== (family === 'agl-standing')) ||
    (d.brand === 'dodo') !== (family === 'dodo') ||
    (!daily && (d.brand === 'covau') !== (family === 'solarmax' || family === 'evmax')) ||
    d.customerType !== 'RESIDENTIAL' ||
    d.fuelType !== 'ELECTRICITY' ||
    d['type'] !==
      (flat || timer || family === 'dodo' || (daily && !marketDaily) ? 'STANDING' : 'MARKET') ||
    (adjusted || sale
      ? controlledLoad || fairUseExampleKWh !== null
      : (!daily && d.brand === 'flow-power') ||
        (!daily &&
          (d.brand === 'globird') !==
            (family === 'zerohero' || family === 'four4free' || family === 'easyev')) ||
        c['pricingModel'] !== model)
  )
    throw Error('Unreviewed product or revision')
  if (!adjusted && !sale && !daily && s.accessReview) throw Error('Unexpected access review')
  if (!daily && s.excessBand !== undefined) throw Error('Unexpected excess band review')
  if (s.primaryLoadSha256 !== undefined && !(daily && scope.endpoint === 'lumo'))
    throw Error('Unexpected primary load review')
  if (!marketDaily && !linked && !sale && family !== 'easyev' && s.marketTermsSha256 !== undefined)
    throw Error('Unexpected market review')
  if (s.conflictingHoursSha256 !== undefined && !marketDaily && !timer)
    throw Error('Unexpected hours review')
  if (s.subscriptionSha256 !== undefined && family !== 'managed-subscription')
    throw Error('Unexpected subscription review')
  const circuit = c['controlledLoad']
  if (controlledLoad ? !Array.isArray(circuit) || !circuit.length : circuit !== undefined)
    throw Error('Check circuit scope')
  const [period] = c.tariffPeriod
  const supplyAUD =
    c.tariffPeriod.length === 1 && period?.['dailySupplyChargeType'] === 'SINGLE'
      ? (price.safeParse(period['dailySupplyCharge']).data ?? null)
      : null
  const { endpoint, planId, lastUpdated } = scope
  const identity = {
    key: hash(canonical([scope, o.sha256])),
    endpoint,
    planId,
    lastUpdated,
    ...o.availability,
    supplyAUD,
  }
  if (family === 'four4free') {
    if (fairUseExampleKWh !== null) throw Error('Unexpected FOUR4FREE assumptions')
    return {
      ...identity,
      ...four4freeTerms(d, controlledLoad, s.eveningOrder ?? null, s.signupNote ?? null),
    }
  }
  if (s.signupNote !== undefined) throw Error('Unexpected sign-up note')
  if (sale) {
    if (s.solarSharerSha256 !== undefined) throw Error('Unexpected standing review')
    return flowSale.parse({
      ...identity,
      ...flowSaleTerms(o, s),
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
      s.eveningOrder !== undefined ||
      s.solarSharerSha256 !== undefined
    )
      throw Error('Unexpected subscription assumptions')
    return subscription.parse({
      ...identity,
      ...subscriptionTerms(o, controlledLoad, s.subscriptionSha256),
      fairUseExampleKWh,
      ...resolveCredits(o, active),
    })
  }
  if (
    family === 'radian' ||
    daily ||
    timer ||
    linked ||
    family === 'evmax' ||
    family === 'easyev'
  ) {
    if (
      fairUseExampleKWh !== null ||
      s.eveningOrder !== undefined ||
      (!daily && s.solarSharerSha256 !== undefined)
    )
      throw Error('Unexpected dated window assumptions')
    if (timer)
      return seasonalTimer.parse({
        ...identity,
        ...timerTerms(o, controlledLoad, s.conflictingHoursSha256),
        ...resolveCredits(o, active),
        family,
        controlledLoad,
        fairUseExampleKWh,
        purchases: null,
      })
    if (linked)
      return linkedSale.parse({
        ...identity,
        ...linkedTerms(o, s.marketTermsSha256),
        family,
        controlledLoad,
        fairUseExampleKWh,
        purchases: null,
        government: [],
      })
    if (family === 'easyev')
      return easyEV.parse({
        ...identity,
        ...easyEVTerms(o, controlledLoad, s.marketTermsSha256),
        family,
        controlledLoad,
        fairUseExampleKWh,
        purchases: null,
        government: [],
      })
    if (family === 'evmax') {
      if (controlledLoad) throw Error('Unexpected EVMax circuit')
      return { ...identity, ...evMaxTerms(o) }
    }
    const terms = daily ? dailyTerms(o, controlledLoad, s) : radianTerms(d, controlledLoad)
    const credits = resolveCredits(o, active)
    if ('fixedOffer' in terms && terms.fixedOffer === null)
      credits.retailer = { basis: 'unresolved', reason: 'unsupported-retailer' }
    return {
      ...identity,
      ...terms,
      purchases: null,
      fairUseExampleKWh,
      ...credits,
    }
  }
  if (family === 'origin') {
    if (fairUseExampleKWh !== null || s.eveningOrder !== undefined)
      throw Error('Unexpected Origin assumptions')
    return { ...identity, endpoint: 'origin', ...originTerms(d, controlledLoad) }
  }
  if (family === 'agl-standing') {
    if (controlledLoad || fairUseExampleKWh !== null || s.eveningOrder !== undefined)
      throw Error('Unexpected AGL Standing Offer assumptions')
    return { ...identity, ...aglStandingTerms(o, active) }
  }
  if (family === 'dodo') {
    if (fairUseExampleKWh !== null || s.eveningOrder !== undefined)
      throw Error('Unexpected Dodo assumptions')
    return {
      ...identity,
      endpoint: 'dodo',
      ...dodoTerms(o, controlledLoad, active, s.solarSharerSha256),
    }
  }
  if (family === 'solarmax') {
    if (controlledLoad || fairUseExampleKWh !== null) throw Error('Unexpected SolarMax assumptions')
    return { ...identity, ...solarMaxTerms(d, s.eveningOrder ?? null) }
  }
  if (family === 'zerohero') {
    if (fairUseExampleKWh !== null || s.eveningOrder !== undefined)
      throw Error('Unexpected ZEROHERO assumptions')
    return { ...identity, ...zeroheroTerms(d, controlledLoad) }
  }
  if (adjusted)
    return { ...identity, ...adjustedTerms(d, family, s.eveningOrder ?? null, s.accessReview) }
  return {
    ...identity,
    family,
    controlledLoad,
    fairUseExampleKWh,
    purchases: purchases(o, family),
    ...resolveCredits(o, active),
  }
}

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
