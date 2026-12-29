// Local illustrative days, independent of the billing engine. Energy is AC kWh
// unless marked as stored, prices are cents. One repeated day per month.
const guide = (() => {
  // Copied for file:// use. Checked against solar-kwh-per-kw-day.csv.
  const adelaide = [6.31, 5.8, 4.66, 3.37, 2.4, 1.95, 2.15, 2.85, 3.93, 4.95, 5.69, 6.41]
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const months = { summer: [9, 10, 11, 0, 1, 2], winter: [3, 4, 5, 6, 7, 8] }
  const efficiency = 0.95 ** 2
  const rate = (bands, h) => bands.findLast(([from]) => from <= h)[1]
  const positive = (x) => Math.max(0, x)
  const count = (k) => months[k].reduce((n, m) => n + days[m], 0)

  // The same load and available PV on every plan. Four hours of midday load
  // and heating, four evening hours and four overnight hours. The PV shape
  // is illustrative. Put more generation near noon on shorter days.
  function household(s, k, m) {
    const winter = k === 'winter'
    const sun = (s.solar * adelaide[m] * (winter ? s.cloudy : s.generation)) / 100
    const heat = winter ? s.heat : 0
    const inputRoom = positive(s.capacity - s.reserve) / 0.95
    const hours = []
    let production = 0,
      excess = 0,
      constrained = 0,
      direct = 0
    for (let h = 8; h < 16; h++) {
      const midday = h >= 11 && h < 15
      const share = winter ? (midday ? 0.2 : h === 9 || h === 10 ? 0.1 : 0) : midday ? 0.15 : 0.1
      const pv = Math.min(s.inverter, sun * share)
      const use = midday ? 1 + heat : 0
      const spare = positive(pv - use)
      const grid = positive(use - pv)
      production += pv
      direct += Math.min(pv, use)
      excess += spare
      constrained += positive(spare - s.exportLimit)
      hours.push({ h, grid, room: spare > 0 ? 0 : Math.min(s.inverter - pv, 6 - grid) })
    }
    const peak = Math.min(s.usage, 4 * s.inverter)
    const night = Math.min(4, 4 * s.inverter)
    const homeInput = Math.min(inputRoom, (peak + night) / efficiency)
    const solarInput = Math.min(excess, homeInput)
    // Allocate surplus that otherwise exceeds the export limit first.
    const unused = excess - solarInput
    const clipped = positive(constrained - solarInput)
    const available = Math.min(
      unused * efficiency,
      (inputRoom - solarInput) * efficiency,
      2 * Math.min(s.exportLimit, positive(s.inverter - s.usage / 4)) +
        Math.min(s.exportLimit, s.inverter),
    )
    return {
      weight: days[m] / count(k),
      hours,
      production,
      direct,
      peak,
      night,
      homeInput,
      solarInput,
      unused,
      clipped,
      available,
    }
  }

  function season(s, k) {
    const samples = months[k].map((m) => household(s, k, m))
    const mean = (key) => samples.reduce((total, f) => total + f.weight * f[key], 0)
    return { samples, limit: mean('available'), production: mean('production') }
  }

  function exportsForDay(p, s, f, share) {
    const overLimit =
      p.solarCreditLimit && (s.solar > p.solarCreditLimit || s.inverter > p.solarCreditLimit)
    const base = overLimit ? null : rate(p.sell, 13)
    const bonus = p.family === 'zerohero' && s.rewards
    const saleRate = bonus ? 10 : rate(p.sell, 19)
    // Store only otherwise spare solar. For a flat credit, export directly.
    // The 10 kW ceiling keeps SolarMax within 30 kWh. ZEROHERO's incentive
    // replaces the base on the first 15 kWh only.
    const target = s.sales && s.strategy !== 'simple' ? f.available * share : 0
    const worthwhile = base !== null && saleRate !== null && saleRate > Math.max(0, base)
    const sold = worthwhile
      ? Math.min(target, saleRate * efficiency > base ? target : f.clipped * efficiency)
      : 0
    const daytimeKWh = positive(f.unused - Math.max(f.clipped, sold / efficiency))
    const daytime = daytimeKWh === 0 ? 0 : base === null ? null : daytimeKWh * base
    const tier = bonus ? { kWh: 15, tail: 2 } : p.exportTier
    const evening = tier
      ? Math.min(tier.kWh, sold) * saleRate + positive(sold - tier.kWh) * tier.tail
      : sold === 0
        ? 0
        : sold * saleRate
    return { daytime, evening, sold, daytimeKWh }
  }

  // FOUR4FREE lists both percentages against usage and supply. Assume
  // they add on the same base. Direct debit also requires on-time payment.
  function paymentPercent(p, s) {
    if (!p.payment || !s.onTime) return 0
    return p.payment.onTime + (s.directDebit ? p.payment.onTimeDebit : 0)
  }

  function day(p, s, f, share) {
    const peakRate = rate(p.buy, 17),
      nightRate = rate(p.buy, 1)
    // Uniform 4–8 pm and midnight–4 am loads. Prioritise peak hours
    // for battery discharge. Origin starts at 5 pm, AGL ends at 1 am.
    const early = rate(p.buy, 16) !== peakRate ? 0.25 : 0
    const late = rate(p.buy, 0) !== nightRate ? 0.25 : 0
    const peakDemand = f.peak * (1 - early) + f.night * late
    const offPeakDemand = f.night * (1 - late) + f.peak * early
    const exports = exportsForDay(p, s, f, share)
    const limit = p.freeWindow
    let midday = 0,
      room = 0,
      shoulder = 0,
      freeHouse = 0
    for (const hour of f.hours) {
      const price = rate(p.buy, hour.h)
      if (price !== null) midday += hour.grid * price
      if (p.hours && price === 0) {
        freeHouse += hour.grid
        room += limit.hourly ? Math.min(hour.room, positive(limit.hourly - hour.grid)) : hour.room
      }
      if (p.shoulder?.includes(hour.h)) shoulder += hour.room
    }
    // At 6 kW the house alone fits inside every known block. A missing
    // block withholds only days that use it, even with charging disabled.
    const needed = s.grid && s.free ? Math.min(f.homeInput - f.solarInput, room) : 0
    if (limit?.kWh === null && (freeHouse > 0 || needed > 0)) {
      return {
        ...exports,
        supply: p.supply,
        freeHouse: null,
        inWindow: null,
        ordinary: null,
        paid: null,
        peak: null,
        outside: null,
        shoulderInput: null,
        net: null,
      }
    }
    const inWindow = limit ? Math.min(needed, positive(limit.kWh - freeHouse)) : 0
    // Keep independent export and free charging opportunities. Never pass
    // wholesale-adjusted rates into the fixed-price top-up calculation.
    if (p.variable) return { ...exports, freeHouse, inWindow, net: null }
    let input = f.solarInput + inWindow,
      outside = 0,
      paid = 0
    // On a repeating day a 4–6 am charge is carried to the next peak.
    // Overnight use ends at 4 am. No paid energy is bought for export.
    function topUp(price, room) {
      if (!s.grid || s.strategy === 'simple') return
      const peak = price < peakRate * efficiency ? peakDemand : 0
      const night = peak === peakDemand && price < nightRate * efficiency ? offPeakDemand : 0
      const add = Math.min(
        room,
        positive(f.homeInput - input),
        positive((peak + night) / efficiency - input),
      )
      input += add
      outside += add
      paid += add * price
    }
    if (p.shoulder) topUp(rate(p.buy, 10), shoulder)
    const shoulderInput = outside
    topUp(nightRate, 2 * Math.min(6, s.inverter))
    const delivered = input * efficiency
    const peakUsed = Math.min(peakDemand, delivered)
    const peak = positive(s.usage * (1 - early) + 4 * late - peakUsed) * peakRate
    const ordinary =
      midday + positive(4 * (1 - late) + s.usage * early - (delivered - peakUsed)) * nightRate

    // Evenly serve the 4–8 pm load. Only assume the reward on days with
    // no evening imports, avoiding the unconfirmed 0.03 kWh boundary.
    const reward = p.family === 'zerohero' && s.reward && s.usage - peakUsed < 1e-8 ? s.hit : 0
    const { daytime, evening } = exports
    const charges = p.supply + ordinary + peak + paid
    const discount = (charges * paymentPercent(p, s)) / 100
    const net = daytime === null ? null : charges - discount - reward - daytime - evening
    return {
      supply: p.supply,
      discount,
      ordinary,
      peak,
      paid,
      reward,
      ...exports,
      net,
      inWindow,
      outside,
      shoulderInput,
      freeHouse,
    }
  }

  function cost(p, s, k, share = s[k] / 100) {
    const result = {}
    for (const f of s.days[k].samples) {
      const values = day(p, s, f, share)
      for (const [key, v] of Object.entries(values)) {
        result[key] = v === null || result[key] === null ? null : (result[key] ?? 0) + v * f.weight
      }
    }
    return result
  }

  return { adelaide, season, cost, count, efficiency, day, paymentPercent }
})()
