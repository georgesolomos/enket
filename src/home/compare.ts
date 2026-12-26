import { refill, solarSale } from './adjusted.ts'
import { catalogue, type Catalogue, type Version } from './catalogue.ts'
import {
  aud,
  creditFor,
  supplyFor,
  day,
  days,
  example,
  household,
  quantity,
  request,
  type HomeRequest,
} from './day.ts'

function retailer(v: Version, date: string) {
  const r = v.retailer
  if (r.basis === 'timed')
    return {
      price: r.outsideAUDPerKWh,
      reason: r.outsideAUDPerKWh === null ? 'daytime-price' : null,
    }
  if (r.basis === 'unresolved') return { price: null, reason: r.reason }
  if (r.basis === 'listed') {
    if (r.applies ? date < r.applies.from || date > r.applies.through : v.family !== 'anytime')
      return { price: null, reason: 'retailer-applicability' }
    if (r.audPerKWh === null) return { price: null, reason: 'missing-price' }
  }
  return { price: r.audPerKWh, reason: null }
}

const held = (reasons: string[]) => ({ status: 'held' as const, reasons })
const indicative = (value: string) => ({ status: 'indicative' as const, value })
type Sample = ReturnType<typeof household>
function season(
  v: Version,
  samples: Sample[],
  months: number[],
  credit: ReturnType<typeof retailer>,
  exclusions: string[],
) {
  const count = months.reduce((sum, m) => sum + days[m]!, 0)
  const adjusted = 'importBasis' in v
  const excluded = exclusions.length > 0
  const holds = new Set(exclusions)
  if (adjusted) holds.add(v.importBasis === 'adjusted' ? 'adjusted-imports' : 'import-terms')
  let freeHouse = 0n,
    freeCharge = 0n,
    paidCharge = 0n,
    delivered = 0n,
    purchases = 0n
  let direct = 0n,
    stored = 0n,
    evening = 0n,
    available = 0n
  let missingFlows = excluded
  const saleHolds = new Set(exclusions)
  for (const m of months) {
    if (excluded) break
    const f = samples[m]!
    const n = BigInt(days[m]!)
    if (adjusted) {
      available += f.available * n
      const sale = solarSale(v.retailer, f)
      if ('hold' in sale) saleHolds.add(sale.hold)
      else {
        direct += sale.direct * n
        stored += sale.sold * n
        evening += sale.credit * n
      }
    } else direct += f.direct * n
    const d = adjusted ? refill(v, f) : day(v, f)
    if (d.hold) {
      missingFlows = true
      holds.add(d.hold)
      continue
    }
    freeHouse += d.freeHouse * n
    freeCharge += d.freeCharge * n
    delivered += d.delivered * n
    if ('purchases' in d) {
      paidCharge += d.paidCharge * n
      purchases += d.purchases * n
    }
  }
  const supply = excluded || v.supplyAUD === null ? null : supplyFor(v.supplyAUD, count)
  if (v.supplyAUD === null) holds.add('missing-supply')
  for (const reason of saleHolds) holds.add(reason)
  const daytime =
    direct === 0n ? 0n : credit.price === null ? null : creditFor(direct, credit.price)
  if (daytime === null) holds.add(credit.reason!)
  const exports = saleHolds.size || daytime === null ? null : daytime + evening
  const total =
    adjusted || missingFlows || supply === null || exports === null
      ? null
      : purchases + supply - exports
  const flow = (value: bigint) => (missingFlows ? null : quantity(value, count))
  return {
    total,
    summary: {
      days: count,
      freeHouseKWh: flow(freeHouse),
      freeChargeKWh: flow(freeCharge),
      paidChargeKWh: adjusted ? null : flow(paidCharge),
      deliveredKWh: flow(delivered),
      directSolarKWh: saleHolds.size ? null : quantity(direct, count),
      availableStoredSolarKWh: adjusted && !excluded ? quantity(available, count) : null,
      storedSolarKWh: adjusted && !saleHolds.size ? quantity(stored, count) : null,
      eveningCreditAUD: !adjusted
        ? null
        : saleHolds.size
          ? held([...saleHolds])
          : {
              ...indicative(aud(evening, count)),
              assumptions: ['eligible-stored-solar', 'daily-tiers'],
            },
      purchasesAUD: adjusted || missingFlows ? null : aud(purchases, count),
      supplyAUD: supply === null ? null : aud(supply, count),
      creditAUD: exports === null ? null : aud(exports, count),
      netAUD: total === null ? held([...holds]) : indicative(aud(total, count)),
    },
  }
}

function evaluate(
  v: Version,
  samples: Sample[],
  at: number,
  date: string,
  home: HomeRequest['home'],
) {
  const credit = retailer(v, date)
  const adjusted = 'importBasis' in v
  const exclusions: string[] = []
  if (adjusted) {
    if (!home.solar) exclusions.push('requires-solar')
    if (!home.battery) exclusions.push('requires-battery')
  }
  const summer = season(v, samples, [9, 10, 11, 0, 1, 2], credit, exclusions)
  const winter = season(v, samples, [3, 4, 5, 6, 7, 8], credit, exclusions)
  const holds = new Set<string>()
  for (const {
    summary: { netAUD },
  } of [summer, winter])
    if (netAUD.status === 'held') for (const reason of netAUD.reasons) holds.add(reason)
  if (v.controlledLoad) holds.add('controlled-load')
  if (v.effectiveTo && Date.parse(v.effectiveTo) < at + 365 * 86400000) holds.add('offer-end')
  const r = v.retailer
  if (
    r.basis === 'listed' &&
    r.applies &&
    credit.price !== null &&
    samples.some((f) => f.direct > 0n) &&
    r.applies.through < new Date(Date.parse(date) + 364 * 86400000).toISOString().slice(0, 10)
  )
    holds.add('retailer-end')
  const annual = holds.size ? null : summer.total! + winter.total!
  const checks = ['meter', 'network-tariff', 'fees', 'export-origin', 'retailer-entitlement']
  if (adjusted)
    checks.push(
      'smart-meter',
      'direct-debit',
      'other-conditions',
      'stored-solar-rights',
      'daily-tiers',
      'market-adjustment',
    )
  if (v.family === 'flow-4free') checks.push('hourly-cap-wording', 'shared-free-window')
  if (v.government.length) checks.push('government-eligibility', 'scheme-combination')
  if (v.controlledLoad) checks.push('controlled-load')
  if (v.family === 'free4') checks.push('fair-use')
  return {
    annual,
    winter: winter.total,
    result: {
      facts: v,
      checks,
      eligibility: exclusions.length ? 'excluded' : 'needs-confirmation',
      exclusions,
      exportOrigin: adjusted ? 'stored-solar-and-direct' : 'direct-solar-only',
      gridPermission: 'unknown',
      storedExportPermission: 'unknown',
      directSolarRate: credit,
      summer: summer.summary,
      winter: winter.summary,
      annualAUD: annual === null ? held([...holds]) : indicative(aud(annual)),
    },
  }
}

// Compare like circuits only. A general-use winter example can help inspect
// a controlled-load version without ever providing a whole-home annual pick.
function suggest(rows: ReturnType<typeof evaluate>[], circuit: 'yes' | 'no' | 'unsure') {
  const matches = rows.filter(
    (r) =>
      r.result.facts.family === 'free4' &&
      (circuit === 'unsure' || r.result.facts.controlledLoad === (circuit === 'yes')),
  )
  const general = matches.filter((r) => !r.result.facts.controlledLoad)
  const pool = general.length ? general : matches
  for (const period of ['annual', 'winter'] as const) {
    let best: bigint | null = null
    const keys: string[] = []
    for (const row of pool) {
      const cost = row[period]
      if (cost === null || (best !== null && cost > best)) continue
      if (best === null || cost < best) keys.length = 0
      keys.push(row.result.facts.key)
      best = cost
    }
    if (keys.length) return { period, keys }
  }
  return { period: 'review' as const, keys: [] }
}

export function compareHome(source: Catalogue, input: HomeRequest) {
  const c = catalogue.parse(source)
  const q = request.parse(input)
  const at = Date.parse(q.at)
  const parts = new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Adelaide',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(at)
  const date = ['year', 'month', 'day'].map((k) => parts.find((p) => p.type === k)!.value).join('-')
  const settings = example(q)
  const supported = c.postcode === q.home.postcode
  const samples = days.map((_, m) => household(settings, m))
  const rows = c.versions
    .filter(
      (v) =>
        supported &&
        Date.parse(v.effectiveFrom) <= at &&
        (!v.effectiveTo || at < Date.parse(v.effectiveTo)),
    )
    .map((v) => evaluate(v, samples, at, date, q.home))
  return {
    version: 2,
    catalogueId: c.catalogueId,
    rulesId: c.rulesId,
    at: q.at,
    coverage: supported ? 'pilot' : 'unsupported',
    assumptions: {
      ...settings,
      localHours: true,
      purchaseUpliftPercent: 10,
      constantFixedRates: true,
      feesExcluded: true,
      conditionalStoredSales:
        q.home.solar &&
        q.home.battery &&
        settings.strategy !== 'set-and-forget' &&
        settings.storedSales !== 'decline',
      conditionalGridCharging: q.home.battery && q.gridCharging !== 'decline',
    },
    versions: Object.fromEntries(rows.map((r) => [r.result.facts.key, r.result])),
    free4: suggest(rows, q.circuit),
  }
}
