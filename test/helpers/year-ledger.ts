import assert from 'node:assert/strict'

// Independent 2027 instructions, with no imports from the worker or its fixtures.
// Keep exact fractions for 95% losses in each direction and half the spare output.
const unit = 28_880_000_000n
const full = (12n * unit * 400n) / 361n
const peak = (8n * unit * 400n) / 361n
const min = (a: bigint, b: bigint) => (a < b ? a : b)
export const dollar = unit * 10_000n
export type Tariff = 'BASE' | 'FREE' | 'EXPORT' | 'DISCOUNT' | 'REWARD' | 'Flat' | 'Timed'
export type Household = { solar: boolean; battery: boolean }

// Independent Adelaide sums in hundred-thousandths of a kWh. Multiply
// each local exposure share by 10 kW and the monthly daily yield. Subtract
// 1 or 4.7 kW at 11–15 and 2 kW at 16–20 before summing positive and
// negative hours separately. In these particular 10 kW examples,
// early production covers the battery target on every day with late
// surplus. Smaller systems can use later input as well (sunlight.test.ts).
const early = [
  4563446, 4169820, 3424462, 1336772, 941040, 726180, 797005, 1112640, 1832643, 3807995, 4315303,
  4745948,
]
const late = [639284, 553040, 286418, 0, 0, 0, 0, 0, 0, 219740, 360184, 570466]
const peakDemand = [
  92730, 122860, 250880, 565785, 711200, 739550, 714430, 646385, 541799, 277735, 185487, 106414,
]
const shortage = [0, 0, 0, 80987, 509840, 716630, 612575, 296255, 40844, 0, 0, 0]
const beforeNoon = [0, 0, 0, 0, 98240, 151955, 127935, 44780, 0, 0, 0, 0]
function schedule(month: number, home: Household, plan: Tariff) {
  const winter = month >= 3 && month <= 8
  const supplement = plan === 'Flat' || plan === 'Timed'
  // Winter panels produce 12 kW at midday. Four hours lose 2 kW
  // each at the 10 kW inverter before meeting 18.8 kWh of heating.
  const clipped = supplement && winter && home.solar ? 8n * unit : 0n
  const local = home.solar && !supplement
  const amount = (series: number[]) => (BigInt(series[month]!) * unit) / 100000n
  const evening = local ? amount(peakDemand) : 8n * unit
  const target = ((evening + 4n * unit) * 400n) / 361n
  const modelled = home.solar ? 0n : winter ? (188n * unit) / 10n : 4n * unit
  const midday = local ? amount(shortage) : modelled
  const fixed = home.solar ? ((winter ? 332n : 560n) * unit) / 10n : 0n
  const available = local ? amount(early) : fixed
  const houseInput = home.battery ? min(available, target) : 0n
  const excess = available - houseInput
  const tiered = plan === 'DISCOUNT' || plan === 'REWARD'
  const room = (2736n * unit) / 100n - evening - 4n * unit
  const forSale = tiered && home.battery ? min(excess / 2n, (room * 200n) / 361n) : 0n
  let cheap = 0n
  let free = 0n,
    paid = 0n
  if (home.battery && plan === 'Timed' && !home.solar) {
    // With no connection limit, the 10 kW inverter can cover the entire
    // evening top-up during the four cheaper hours in both seasons.
    paid = peak
    cheap = peak
  }
  if (home.battery && !supplement) {
    if (home.solar) {
      // May–August need a refill. Each has enough physical and free
      // allowance room even at the later noon start.
      free = target - houseInput
    } else if (!winter) free = plan === 'DISCOUNT' ? 12n * unit : full
    else {
      free = plan === 'DISCOUNT' ? 0n : (52n * unit) / 10n
      paid = peak - free
    }
  }
  return {
    clipped,
    cheap,
    midday,
    evening,
    shoulder: local ? amount(beforeNoon) : midday / 4n,
    pv: houseInput + forSale,
    direct: excess - forSale + (local ? amount(late) : 0n),
    paid,
    free,
    sale: (forSale * 361n) / 400n,
  }
}

// Rates in hundredths of a cent including GST. Apply the two five-point
// discounts to supply and purchases, never to exports.
function invoice(plan: Tariff, night: bigint, evening: bigint, flow: ReturnType<typeof schedule>) {
  const { midday, paid, sale, direct, cheap } = flow
  if (plan === 'Flat') return dollar + (night + evening + midday) * 3000n - direct * 400n
  if (plan === 'Timed')
    return (
      dollar +
      (night + paid - cheap) * 2000n +
      evening * 4500n +
      (midday + cheap) * 1000n -
      direct * 400n
    )
  const supply = plan === 'EXPORT' ? 12100n : 11000n
  const shoulder = plan === 'REWARD' ? flow.shoulder : 0n
  const excess = plan === 'DISCOUNT' && midday > 16n * unit ? midday - 16n * unit : 0n
  const gross = supply * unit + (night + paid + shoulder + excess) * 2200n + evening * 4400n
  const first = min(sale, 2n * unit)
  const credit = first * 3000n + (sale - first) * 1000n
  if (plan === 'DISCOUNT') return (gross * 9n) / 10n - credit
  if (plan === 'REWARD') {
    assert.equal(evening, 0n)
    return gross - credit / 2n - 6800n * unit
  }
  return gross - direct * (plan === 'EXPORT' ? 1000n : 400n)
}

export function detailedYear(plan: Tariff, home: Household) {
  if (plan === 'REWARD') assert.ok(home.solar && home.battery)
  // Start at local midnight with the previous December evening's carry.
  // Inventory in deliverable AC units above the protected 3.2 kWh.
  let start = 0n
  if (home.battery && (home.solar || plan === 'BASE' || plan === 'EXPORT' || plan === 'FREE'))
    start = 4n * unit
  if (home.battery && !home.solar && plan === 'DISCOUNT') start = (283n * unit) / 100n
  let inventory = start,
    cost = 0n
  let eveningImports = 0n,
    overnightImports = 0n
  const totals = { clipped: 0n, paid: 0n, free: 0n, pv: 0n, direct: 0n, sale: 0n, midday: 0n }
  // UTC enumerates civil labels only. The overnight 4 kWh spans the
  // whole local block even on a 23 or 25 hour date.
  for (let date = Date.UTC(2027, 0, 1); date < Date.UTC(2028, 0, 1); date += 86400000) {
    const flow = schedule(new Date(date).getUTCMonth(), home, plan)
    for (const field of Object.keys(totals) as (keyof typeof totals)[]) totals[field] += flow[field]
    const night = 4n * unit - inventory
    assert.ok(night >= 0n)
    inventory = ((flow.paid + flow.pv + flow.free) * 361n) / 400n
    assert.ok(inventory <= (home.battery ? (2736n * unit) / 100n : 0n))
    const served = min(flow.evening, inventory)
    inventory -= served + flow.sale
    assert.ok(inventory >= 0n)
    eveningImports += flow.evening - served
    overnightImports += night
    cost += invoice(plan, night, flow.evening - served, flow)
  }
  assert.equal(inventory, start)
  return { cost, totals: { ...totals, eveningImports, overnightImports }, unit, start }
}
