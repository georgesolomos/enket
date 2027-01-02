import type { EveningStudy } from './incentives.ts'
import { retained, supplied, dayMs, nightEnd, eveningStart, eveningEnd } from './usage.ts'
import { activities, serve, qualifiesHourly, type Activity, type Flow } from './activity.ts'
import { capacity, energy, input, kWh, min, output, positive, rate } from './day.ts'
import type { Settings } from './request.ts'
import type { Period, Schedule } from './schedule.ts'
import type { Recurring } from './terms.ts'
import { creditApplies, offered } from './sales.ts'

type Conditions = Pick<
  Recurring,
  'creditDates' | 'purchaseGST' | 'key' | 'reward' | 'importHold'
> & { eveningStudy?: EveningStudy }
type Circuit = NonNullable<Recurring['automatic']>['circuits'][number]
type Pool = {
  remaining: bigint
  excess: string | null
  second?: { remaining: bigint; tail: string }
}
type Pools = Map<Period | number, Map<string, Pool>>

// Each reviewed period owns one allowance per opening date. The
// resolver supplies reset even on the far side of a midnight crossing.
function pool(pools: Pools, { source, reset }: Flow['buy']) {
  const tier = source?.allowance
  if (!source || !tier || tier === 'uncapped') return
  const id = source.pool ?? source
  let dates = pools.get(id)
  if (!dates) {
    dates = new Map()
    pools.set(id, dates)
  }
  let bucket = dates.get(reset!)
  if (!bucket) {
    bucket = { remaining: energy(tier.firstKWh), excess: tier.excess }
    if (tier.second)
      bucket.second = { remaining: energy(tier.second.nextKWh), tail: tier.second.tail }
    dates.set(reset!, bucket)
  }
  return bucket
}

// Only for arithmetic after missing prices have been held or excluded.
// Unpriced rows can still carry zero demand in a daily total.
function price(x: Flow) {
  if (x.buy.price === null) return 0n
  // Use common tenths for comparison. Only GST-exclusive automatic
  // purchases can carry a GST-inclusive rebate.
  return rate(x.buy.price) * 11n - (x.rebate ? rate(x.rebate) * 10n : 0n)
}
function order(a: bigint, b: bigint) {
  if (a === b) return 0
  return a < b ? -1 : 1
}

// A paid refill must displace more than its cost after both losses.
// A missing or tiered price makes the marginal saving uncertain.
function worthwhile(activity: Activity, cost: bigint, charged: bigint) {
  let avoided = 0n
  for (const row of activity.evening) {
    if (!row.deliverable) continue
    const allowance = row.buy.source?.allowance
    if (row.buy.price === null) return 0n
    if (allowance !== undefined && allowance !== 'uncapped') return 0n
    avoided += price(row) * row.deliverable
  }

  const target = activity.day.peakTarget
  if (avoided * retained <= cost * supplied * target) return 0n
  return positive(input(target) - charged)
}

function ranked(rows: Flow[]) {
  return rows
    .filter(({ from, room, buy }) => {
      if (from < nightEnd || from >= eveningStart) return false
      return room > 0n && !buy.source?.houseOnly && buy.price !== null
    })
    .sort((a, b) => order(price(a), price(b)))
}

function refill(activity: Activity, home: Settings, pools: Pools) {
  if (!activity.day.needed) return
  const automatic = home.strategy === 'set-and-forget'
  const skipPaid = automatic || home.freeCharging === 'only'
  const earlySolar = activity.day.solarCharge - activity.day.afterCharge
  let needed = activity.day.needed
  for (const row of ranked(activity.rows)) {
    if (!needed) break
    const free = price(row) === 0n
    if (free ? home.freeCharging === 'decline' : skipPaid) continue
    if (row.buy.source?.allowance === null) {
      if (free) activity.uncertainRefill = true
      continue
    }
    const limit = pool(pools, row.buy)
    const available = min(row.room, limit?.remaining ?? row.room)
    const charged = earlySolar + activity.day.needed - needed
    const useful = free ? needed : worthwhile(activity, price(row), charged)
    row.charge = min(needed, min(available, useful))
    needed -= row.charge
    if (limit) limit.remaining -= row.charge
  }
}

function buy(row: Flow, pools: Pools, circuit?: Circuit) {
  const purchased = row.house + row.charge
  const dedicated = circuit && row.dedicated ? row.dedicated * rate(circuit.unitPrice) : 0n
  if (row.connection !== null && purchased + row.dedicated > row.connection)
    return { hold: 'import-limit' }
  if (!purchased) return { cost: dedicated }

  const { buy: tariff } = row
  if (tariff.price === null) return { hold: 'import-terms' }
  if (tariff.source?.allowance === null) return { hold: 'missing-fair-use' }

  const tier = pool(pools, tariff)
  const first = min(purchased, tier?.remaining ?? purchased)
  if (tier) tier.remaining -= first
  row.excess = purchased - first

  const firstRate = rate(tariff.price)
  if (firstRate === 0n) row.free = min(first, row.house)
  const firstCost = first * firstRate + dedicated
  if (tier?.excess == null) {
    if (row.excess) return { hold: 'unknown-excess' }
    return { cost: firstCost }
  }
  return { cost: firstCost + row.excess * rate(tier.excess) }
}

function reward(terms: Conditions, home: Settings, peak: bigint, rows: Flow[]) {
  if (terms.eveningStudy) return terms.eveningStudy.reward(rows, home.rewardPercent[terms.key])
  if (!terms.reward) return 0n
  if (terms.reward.hourly ? !qualifiesHourly(rows) : peak !== 0n) return 0n
  const { noEveningImportsAUD, examplePercent } = terms.reward
  const percent = home.rewardPercent[terms.key] ?? examplePercent
  const fullReward = rate(noEveningImportsAUD) * kWh * 10n
  return (fullReward * BigInt(percent)) / 100n
}

type Priced = { flow: Flow; amount: ReturnType<typeof buy> }

// Only a free period starting at noon leaves an 11:00 shoulder.
const shoulderStart = 11 * 60
const noon = 12 * 60

function purchases(activity: Activity, home: Settings, terms: Conditions, items: Priced[]) {
  const holds = new Set<string>()
  if (terms.importHold) holds.add('import-terms')
  if (activity.uncertainRefill) holds.add('missing-fair-use')

  let usage = 0n
  for (const { amount } of items) {
    if (amount.hold) holds.add(amount.hold)
    usage += amount.cost ?? 0n
  }
  // Amounts carry one decimal place for the 10% purchase uplift.
  const gstFactor = terms.purchaseGST === 'included' ? 10n : 11n
  const cost = holds.size ? undefined : usage * gstFactor

  // An unknown excess price holds dollars alone. These other holds
  // prevent attributing the quantities to individual routines as well.
  const uncertain =
    holds.has('missing-fair-use') || holds.has('import-terms') || holds.has('import-limit')
  function total(read: (flow: Flow) => bigint) {
    if (uncertain) return undefined
    return items.reduce((sum, { flow }) => sum + read(flow), 0n)
  }

  const peak = total((row) => (row.from >= eveningStart && row.from < eveningEnd ? row.house : 0n))
  const noonStart = activity.rows.some(({ from, buy }) => {
    if (from !== noon || buy.source?.from !== '12:00') return false
    return buy.price !== null && rate(buy.price) === 0n
  })
  const shoulder = total(({ from, house }) => {
    if (!noonStart || from < shoulderStart || from >= noon) return 0n
    return house
  })

  return {
    holds,
    cost,
    peak,
    night: total((row) => (row.from < nightEnd ? row.house : 0n)),
    reward: peak === undefined ? undefined : reward(terms, home, peak, activity.rows),
    delivered: total((row) => row.served),
    freeHouse: total((row) => row.free),
    excess: total((row) => row.excess),
    shoulder,
    freeCharge: total((row) => (row.charge && !price(row) ? row.charge : 0n)),
    paidCharge: total((row) => (row.charge && price(row) ? row.charge : 0n)),
  }
}

// Higher than any 12-digit scheduled price (schedule.ts). This is
// solely a sorting weight. Missing credits still have null value.
const unpricedExportWeight = rate('9999999999999')

function solarSources(activity: Activity) {
  // Prefer otherwise curtailed solar, then displace the cheapest known
  // direct exports. Unknown credits remain a hold wherever exports remain.
  const sources = activity.rows.filter((row) => {
    if (row.storagePeriod === 'direct-only') return false
    return row.direct || row.curtailed
  })
  function weight({ sell }: Flow) {
    return sell.price === null ? unpricedExportWeight : rate(sell.price)
  }
  const priced = sources.toSorted((a, b) => order(weight(a), weight(b)))

  function displacedRate({ sell }: Flow) {
    if (sell.price === null) return null
    const tier = sell.source?.allowance
    if (tier !== undefined && tier !== 'uncapped') return null
    return rate(sell.price)
  }
  return [
    ...sources.map((row) => ({ row, kind: 'curtailed' as const, cost: 0n })),
    ...priced.map((row) => ({ row, kind: 'direct' as const, cost: displacedRate(row) })),
  ]
}

function store(activity: Activity) {
  const sources = solarSources(activity)
  const { solarCharge, afterCharge } = activity.day
  let early = solarCharge - afterCharge
  let late = afterCharge
  for (const { row, kind } of sources) {
    const beforeDischarge = row.storagePeriod === 'early'
    const take = min(beforeDischarge ? early : late, row[kind])
    row.solarForHouse += take
    row.solar += take
    row[kind] -= take
    if (beforeDischarge) early -= take
    else late -= take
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
  let earlySurplus = 0n
  let lateSurplus = 0n
  for (const x of a.rows) {
    if (x.until > last) break
    if (x.storagePeriod === 'direct-only') break
    if (x.storagePeriod === 'early') earlySurplus += x.direct + x.curtailed
    else lateSurplus += x.direct + x.curtailed
  }
  const room = rows.reduce((n, x) => n + x.saleRoom, 0n)
  const available = min(room, output(min(before, earlySurplus) + min(after, lateSurplus)))
  return {
    before,
    after,
    remaining: offered({ ...a.day, available }, s),
    displaced: 0n,
  }
}
function fundSale(
  row: Flow,
  sources: ReturnType<typeof store>,
  budget: ReturnType<typeof saleBudget>,
  value: bigint,
  limit: bigint,
) {
  let left = min(limit, budget.remaining)
  for (const { row: source, kind, cost } of sources) {
    if (!left || cost === null || value * retained <= cost * supplied) break
    // Only earlier surplus can fund a sale. Never charge while selling.
    if (source.until > row.from || source.sold) continue
    let available = source[kind]
    if (source.storagePeriod === 'early') available = min(available, budget.before)
    if (row.from >= eveningEnd) available = min(available, budget.after)
    const sale = min(left, output(available))
    const charge = input(sale)
    if (source.storagePeriod === 'early') budget.before -= charge
    if (row.from >= eveningEnd) budget.after -= charge
    if (kind === 'direct') budget.displaced += charge
    source[kind] -= charge
    source.solar += charge
    row.sold += sale
    budget.remaining -= sale
    left -= sale
  }
}
function sellStored(a: Activity, s: Settings, pools: Pools, sources: ReturnType<typeof store>) {
  const rows = a.rows.filter(
    (x) => x.from >= eveningStart && x.stored.price !== null && !x.solar && x.saleRoom,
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
  const next = min(x.direct - first, tier?.second?.remaining ?? x.direct - first)
  if (tier?.second) tier.second.remaining -= next
  return (
    first * rate(x.sell.price) +
    next * rate(tier?.excess ?? '0') +
    (x.direct - first - next) * rate(tier?.second?.tail ?? '0')
  )
}
function exportsFor(a: Activity, s: Settings, r: Conditions, pools: Pools, directFirst: boolean) {
  const sources = store(a)
  const active = creditApplies(r, a.date)
  // These direct exports cannot fund a later sale (solarSources excludes
  // tiered displacement). Reserve their premium before deciding whether
  // the marginal stored kWh covers losses and the forgone direct credit.
  const reserved = new Map<Flow, bigint | null>()
  if (directFirst)
    for (const x of a.rows) {
      if (x.sell.source && x.sell.source === x.stored.source)
        reserved.set(x, directCredit(x, pools))
    }
  const sale = active ? sellStored(a, s, pools, sources) : { credit: 0n, displaced: 0n }
  let credit = sale.credit
  let direct = 0n
  let sold = 0n
  let curtailed = 0n
  let unknown = false
  for (const x of a.rows) {
    const amount = reserved.has(x) ? reserved.get(x)! : directCredit(x, pools)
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
  home: Settings,
  schedule: Schedule,
  date: string,
  terms: Conditions,
  mode: 'all' | 'repeating' | 'matched' = 'all',
  circuit?: Circuit,
) {
  const days = activities(home, schedule, date, mode, !!circuit)

  if (terms.eveningStudy) {
    if (schedule.clock !== 'LOCAL' || !home.usageRegion || terms.reward)
      throw Error('Expected hourly local usage without another reward')
    for (const day of days) terms.eveningStudy.prepare(day.rows)
  }

  // Reserve all household demand first, including later rows in the
  // same window. Actual billing below uses a fresh set of allowances.
  const reserved: Pools = new Map()
  for (const today of days)
    for (const row of today.rows) {
      const bucket = pool(reserved, row.buy)
      if (bucket) bucket.remaining = positive(bucket.remaining - row.house)
    }

  for (const [i, today] of days.entries()) {
    refill(today, home, reserved)
    const next = days[i + 1] ?? days[1]!
    // Never bring energy from the unpriced lead-in into the cyclic year.
    if (i === 0) serve(today, { ...next, night: next.night.map((x) => ({ ...x })) })
    else serve(today, next)
  }

  // Spend allowances on the actual contract dates before grouping nights.
  // Assign 00–04 to the preceding evening, including the cyclic first night.
  const pools: Pools = new Map()
  const priced = days.map(({ rows }) =>
    rows.map((flow) => ({ flow, amount: buy(flow, pools, circuit) })),
  )

  return days.slice(1).flatMap((today, i) => {
    if (today.occurrences === 0) return []
    const daytime = priced[i + 1]!.filter((x) => x.flow.from >= nightEnd)
    const night = (priced[i + 2] ?? priced[1]!).filter((x) => x.flow.from < nightEnd)
    const next = days[i + 2]
    // A representative date covers every date up to the next sample.
    const elapsed = next ? Date.parse(next.date) - Date.parse(today.date) : dayMs
    return {
      activity: today,
      day: today.day,
      weight: BigInt(today.occurrences ?? elapsed / dayMs),
      buys: purchases(today, home, terms, [...daytime, ...night]),
      exports: exportsFor(
        today,
        home,
        terms,
        pools,
        !!terms.eveningStudy || schedule.sharedExportTier === 'direct-first',
      ),
    }
  })
}
