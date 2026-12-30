import { activities, serve, type Activity, type Flow } from './activity.ts'
import { capacity, energy, input, kWh, min, output, positive, rate } from './day.ts'
import type { Settings } from './request.ts'
import type { Period, Schedule } from './schedule.ts'
import type { Recurring } from './terms.ts'
import { creditApplies, offered } from './sales.ts'

type Conditions = Pick<Recurring, 'creditDates' | 'purchaseGST' | 'key' | 'reward' | 'importHold'>
type Pool = { remaining: bigint; excess: string | null }
type Pools = Map<Period, Map<string, Pool>>
function pool(pools: Pools, { source, reset }: Flow['buy']) {
  const tier = source?.allowance
  if (!source || !tier || tier === 'uncapped') return
  let dates = pools.get(source)
  if (!dates) {
    dates = new Map()
    pools.set(source, dates)
  }
  let bucket = dates.get(reset!)
  if (!bucket) {
    bucket = { remaining: energy(tier.firstKWh), excess: tier.excess }
    dates.set(reset!, bucket)
  }
  return bucket
}
function price(x: Flow) {
  return x.buy.price === null ? 0n : rate(x.buy.price)
}
function order(a: bigint, b: bigint) {
  if (a === b) return 0
  return a < b ? -1 : 1
}
function ranked(rows: Flow[]) {
  return rows
    .filter(
      (x) =>
        x.from >= 240 && x.from < 960 && x.room && !x.buy.source?.houseOnly && x.buy.price !== null,
    )
    .sort((a, b) => order(price(a), price(b)))
}
function worthwhile(a: Activity, cost: bigint, charged: bigint) {
  // Discharge displaces purchases only where solar leaves residual demand. Decline
  // optional paid arbitrage when a tier makes marginal value uncertain.
  if (
    a.evening
      .filter((x) => x.deliverable)
      .some(
        (x) =>
          x.buy.price === null ||
          (x.buy.source?.allowance !== undefined && x.buy.source.allowance !== 'uncapped'),
      )
  )
    return 0n
  const avoided = a.evening.reduce((n, x) => n + price(x) * x.deliverable, 0n)
  if (avoided * 361n <= cost * 400n * a.day.peakTarget) return 0n
  return positive(input(a.day.peakTarget) - charged)
}
function refill(a: Activity, s: Settings, pools: Pools) {
  const skipPaid = s.strategy === 'set-and-forget' || s.freeCharging === 'only'
  let needed = a.day.needed
  for (const x of ranked(a.rows)) {
    if (!needed) break
    const free = price(x) === 0n
    if (free ? s.freeCharging === 'decline' : skipPaid) continue
    if (x.buy.source?.allowance === null) {
      if (free) a.uncertainRefill = true
      continue
    }
    const limit = pool(pools, x.buy)
    const available = min(x.room, limit?.remaining ?? x.room)
    const charged = a.day.solarCharge - a.day.afterCharge + a.day.needed - needed
    const useful = free ? needed : worthwhile(a, price(x), charged)
    x.charge = min(needed, min(available, useful))
    needed -= x.charge
    if (limit) limit.remaining -= x.charge
  }
}
function buy(x: Flow, pools: Pools) {
  const purchased = x.house + x.charge
  if (!purchased) return { cost: 0n }
  if (x.connection !== null && purchased > x.connection) return { hold: 'import-limit' }
  if (x.buy.price === null) return { hold: 'import-terms' }
  if (x.buy.source?.allowance === null) return { hold: 'missing-fair-use' }
  const tier = pool(pools, x.buy)
  const first = min(purchased, tier?.remaining ?? purchased)
  if (tier) tier.remaining -= first
  x.excess = purchased - first
  if (!price(x)) x.free = min(first, x.house)
  if (x.excess && tier?.excess == null) return { hold: 'unknown-excess' }
  return { cost: first * price(x) + x.excess * rate(tier?.excess ?? '0') }
}
function reward(r: Conditions, s: Settings, peak: bigint) {
  if (peak || !r.reward) return 0n
  return (
    (rate(r.reward.noEveningImportsAUD) *
      kWh *
      10n *
      BigInt(s.rewardPercent[r.key] ?? r.reward.examplePercent)) /
    100n
  )
}
type Priced = { flow: Flow; amount: ReturnType<typeof buy> }
function purchases(a: Activity, s: Settings, r: Conditions, items: Priced[]) {
  const holds = new Set<string>()
  if (r.importHold) holds.add('import-terms')
  if (a.uncertainRefill) holds.add('missing-fair-use')
  let usage = 0n
  for (const { amount } of items) {
    if (amount.hold) holds.add(amount.hold)
    usage += amount.cost ?? 0n
  }
  const sum = (read: (x: Flow) => bigint) => items.reduce((n, x) => n + read(x.flow), 0n)
  const peak = sum((x) => (x.from >= 960 ? x.house : 0n))
  const night = sum((x) => (x.from < 240 ? x.house : 0n))
  const noonStart = a.rows.some(
    (x) => x.from === 720 && x.buy.source?.from === '12:00' && x.buy.price !== null && !price(x),
  )
  const uncertain =
    holds.has('missing-fair-use') || holds.has('import-terms') || holds.has('import-limit')
  const cost = holds.size ? undefined : usage * (r.purchaseGST === 'included' ? 10n : 11n)
  return {
    holds,
    cost,
    peak: uncertain ? undefined : peak,
    night: uncertain ? undefined : night,
    reward: uncertain ? undefined : reward(r, s, peak),
    delivered: uncertain ? undefined : sum((x) => x.served),
    freeHouse: uncertain ? undefined : sum((x) => x.free),
    excess: uncertain ? undefined : sum((x) => x.excess),
    shoulder: uncertain
      ? undefined
      : sum((x) => (noonStart && x.from >= 660 && x.from < 720 ? x.house : 0n)),
    freeCharge: uncertain ? undefined : sum((x) => (price(x) ? 0n : x.charge)),
    paidCharge: uncertain ? undefined : sum((x) => (price(x) ? x.charge : 0n)),
  }
}
function solarSources(a: Activity) {
  // Prefer otherwise curtailed solar, then displace the cheapest known
  // direct exports. Unknown credits remain a hold wherever exports remain.
  const sources = a.rows.filter((x) => x.direct || x.curtailed)
  const priced = sources.toSorted((a, b) => {
    const cost = (x: Flow) => rate(x.sell.price ?? '9999999999999')
    return order(cost(a), cost(b))
  })
  return [
    ...sources.map((x) => ({ x, kind: 'curtailed' as const, cost: 0n })),
    ...priced.map((x) => ({
      x,
      kind: 'direct' as const,
      cost:
        x.sell.price === null ||
        (x.sell.source?.allowance !== undefined && x.sell.source.allowance !== 'uncapped')
          ? null
          : rate(x.sell.price),
    })),
  ]
}
const eveningEnd = 20 * 60
function store(a: Activity) {
  const sources = solarSources(a)
  const { solarCharge, afterCharge } = a.day
  let first = solarCharge - afterCharge,
    later = afterCharge
  for (const { x, kind } of sources) {
    const take = min(x.from < eveningEnd ? first : later, x[kind])
    x.solarForHouse += take
    x.solar += take
    x[kind] -= take
    if (x.from < eveningEnd) first -= take
    else later -= take
  }
  return sources
}
// A charge before evening demand must fit alongside the household
// refill. A later charge only shares space with the overnight carry.
function saleBudget(a: Activity, s: Settings, rows: Flow[]) {
  const cap = capacity(s)
  const last = rows.at(-1)!.from
  const grid = a.rows.reduce((n, x) => n + x.charge, 0n)
  const before = positive(cap - grid - (a.day.solarCharge - a.day.afterCharge))
  const after = positive(cap - input(a.closing))
  let earlySurplus = 0n,
    lateSurplus = 0n
  for (const x of a.rows) {
    if (x.until > last) break
    if (x.from < eveningEnd) earlySurplus += x.direct + x.curtailed
    else lateSurplus += x.direct + x.curtailed
  }
  const room = rows.reduce((n, x) => n + x.saleRoom, 0n)
  const available = min(room, output(min(before, earlySurplus) + min(after, lateSurplus)))
  return { before, after, remaining: offered({ ...a.day, available }, s), displaced: 0n }
}
function fundSale(
  row: Flow,
  sources: ReturnType<typeof store>,
  budget: ReturnType<typeof saleBudget>,
  value: bigint,
  limit: bigint,
) {
  let left = min(limit, budget.remaining)
  for (const { x, kind, cost } of sources) {
    if (!left || cost === null || value * 361n <= cost * 400n) break
    // Only earlier surplus can fund a sale. Never charge while selling.
    if (x.until > row.from || x.sold) continue
    let available = x[kind]
    if (x.from < eveningEnd) available = min(available, budget.before)
    if (row.from >= eveningEnd) available = min(available, budget.after)
    const sale = min(left, output(available))
    const charge = input(sale)
    if (x.from < eveningEnd) budget.before -= charge
    if (row.from >= eveningEnd) budget.after -= charge
    if (kind === 'direct') budget.displaced += charge
    x[kind] -= charge
    x.solar += charge
    row.sold += sale
    budget.remaining -= sale
    left -= sale
  }
}
function sellStored(a: Activity, s: Settings, pools: Pools, sources: ReturnType<typeof store>) {
  const rows = a.rows.filter(
    (x) => x.from >= 960 && x.stored.price !== null && !x.solar && x.saleRoom,
  )
  if (!rows.length) return { credit: 0n, displaced: 0n }
  const budget = saleBudget(a, s, rows)
  let credit = 0n
  for (const row of rows) {
    const tier = pool(pools, row.stored)
    const first = min(row.saleRoom, tier?.remaining ?? row.saleRoom)
    const steps = [
      { limit: first, price: row.stored.price },
      { limit: row.saleRoom - first, price: tier?.excess },
    ]
    for (const step of steps) {
      if (!budget.remaining || step.price == null || row.stored.source?.allowance === null) break
      const value = rate(step.price)
      const opening = row.sold
      fundSale(row, sources, budget, value, step.limit)
      const sold = row.sold - opening
      credit += sold * value
      if (tier) tier.remaining = positive(tier.remaining - sold)
      if (sold < step.limit) break
    }
  }
  return { credit, displaced: budget.displaced }
}
function directCredit(x: Flow, pools: Pools) {
  if (!x.direct) return 0n
  if (x.sell.price === null || x.sell.source?.allowance === null) return null
  const tier = pool(pools, x.sell)
  const first = min(x.direct, tier?.remaining ?? x.direct)
  if (tier) tier.remaining -= first
  if (first < x.direct && tier?.excess == null) return null
  return first * rate(x.sell.price) + (x.direct - first) * rate(tier?.excess ?? '0')
}
function exportsFor(a: Activity, s: Settings, r: Conditions, pools: Pools) {
  const sources = store(a)
  const active = creditApplies(r, a.date)
  const sale = active ? sellStored(a, s, pools, sources) : { credit: 0n, displaced: 0n }
  let credit = sale.credit
  let direct = 0n,
    sold = 0n,
    curtailed = 0n,
    unknown = false
  for (const x of a.rows) {
    const amount = directCredit(x, pools)
    if (amount === null || (!active && x.direct)) unknown = true
    credit += amount ?? 0n
    direct += x.direct
    sold += x.sold
    curtailed += x.curtailed
  }
  const storedInput = input(sold)
  return {
    direct,
    sold,
    curtailed,
    storedInput,
    displaced: sale.displaced,
    credit: unknown ? null : credit * 10n,
  }
}
/** Price the same local loads and PV in chronological intervals. Reserve
 * shared caps for household demand before offering any surplus to storage. */
export function dispatch(
  s: Settings,
  schedule: Schedule,
  date: string,
  r: Conditions,
  mode: 'all' | 'repeating' = 'all',
) {
  const days = activities(s, schedule, date, mode)
  const reserved: Pools = new Map()
  for (const a of days)
    for (const row of a.rows) {
      const bucket = pool(reserved, row.buy)
      if (bucket) bucket.remaining = positive(bucket.remaining - row.house)
    }
  for (const [i, a] of days.entries()) {
    refill(a, s, reserved)
    const next = days[i + 1] ?? days[1]!
    // Never bring energy from the unpriced lead-in into the cyclic year.
    if (i === 0) serve(a, { ...next, night: next.night.map((x) => ({ ...x })) })
    else serve(a, next)
  }
  // Spend allowances on the actual contract dates before grouping nights.
  // Assign 00–04 to the preceding evening, including the cyclic first night.
  const pools: Pools = new Map()
  const priced = days.map((a) => a.rows.map((flow) => ({ flow, amount: buy(flow, pools) })))
  return days.slice(1).map((a, i) => {
    const daytime = priced[i + 1]!.filter((x) => x.flow.from >= 240)
    const night = (priced[i + 2] ?? priced[1]!).filter((x) => x.flow.from < 240)
    const next = days[i + 2]
    return {
      activity: a,
      day: a.day,
      weight: next ? BigInt((Date.parse(next.date) - Date.parse(a.date)) / 86400000) : 1n,
      buys: purchases(a, s, r, [...daytime, ...night]),
      exports: exportsFor(a, s, r, pools),
    }
  })
}
