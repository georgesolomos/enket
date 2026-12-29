import assert from 'node:assert/strict'

// Independent 2027 instructions, with no imports from the worker or its fixtures.
// Keep exact fractions for 95% losses in each direction and half the spare output.
const unit = 722_000_000n
const full = (12n * unit * 400n) / 361n
const peak = (8n * unit * 400n) / 361n
const min = (a: bigint, b: bigint) => (a < b ? a : b)
export const dollar = unit * 10_000n
export type Tariff = 'BASE' | 'FREE' | 'EXPORT' | 'DISCOUNT' | 'REWARD' | 'Flat' | 'Timed'
export type Household = { solar: boolean; battery: boolean }

// AC kWh in tenths after the house, before charging. Imports
// and positive surplus can occur at different hours of the same day.
const surplus = [591, 540, 426, 149, 52, 39, 43, 97, 205, 455, 529, 601]
const shortfall = [0, 0, 0, 0, 0, 32, 16, 0, 0, 0, 0, 0]
function schedule(month: number, home: Household, plan: Tariff) {
  const winter = month >= 3 && month <= 8
  const supplement = plan === 'Flat' || plan === 'Timed'
  // Winter panels produce 12 kW at midday. Four hours lose 2 kW
  // each at the 10 kW inverter before meeting 18.8 kWh of heating.
  const clipped = supplement && winter && home.solar ? 8n * unit : 0n
  const spare = supplement ? (winter ? 332 : 560) : surplus[month]!
  const grid = supplement ? 0 : shortfall[month]!
  const house = home.solar ? grid : winter ? 188 : 40
  const available = home.solar ? (BigInt(spare) * unit) / 10n : 0n
  const houseInput = home.battery ? min(available, full) : 0n
  const excess = available - houseInput
  const tiered = plan === 'DISCOUNT' || plan === 'REWARD'
  // Only these two accept stored exports. Offer half of 15.36 kWh
  // or half the output left in the smaller April and September surpluses.
  const forSale = tiered && home.battery ? min(excess / 2n, (768n * unit * 4n) / 361n) : 0n
  let cheap = 0n
  let free = 0n,
    paid = 0n
  if (home.battery && plan === 'Timed' && !home.solar) {
    // A noon refill at 10 cents has 5 kW of room in summer and
    // 1.3 kW in winter. The 20-cent morning timer covers the shortfall.
    paid = peak
    cheap = min(peak, winter ? (52n * unit) / 10n : 20n * unit)
  }
  if (home.battery && !supplement) {
    if (home.solar) {
      // May and August have midday surplus throughout. Only May needs
      // a paid top-up. June and July leave room throughout the free window.
      if (month === 4) paid = peak - houseInput
      if (month === 5 || month === 6) free = full - houseInput
    } else if (!winter) free = plan === 'DISCOUNT' ? 12n * unit : full
    else {
      free = plan === 'DISCOUNT' ? 0n : (52n * unit) / 10n
      paid = peak - free
    }
  }
  return {
    clipped,
    cheap,
    midday: (BigInt(house) * unit) / 10n,
    pv: houseInput + forSale,
    direct: excess - forSale,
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
  const shoulder = plan === 'REWARD' ? midday / 4n : 0n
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
    const served = min(8n * unit, inventory)
    inventory -= served + flow.sale
    assert.ok(inventory >= 0n)
    eveningImports += 8n * unit - served
    overnightImports += night
    cost += invoice(plan, night, 8n * unit - served, flow)
  }
  assert.equal(inventory, start)
  return { cost, totals: { ...totals, eveningImports, overnightImports }, unit, start }
}
