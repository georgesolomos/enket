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

  function day(p, s, f, share) {
    const peakRate = rate(p.buy, 17),
      nightRate = rate(p.buy, 1)
    const base = rate(p.sell, 13)
    const bonus = p.id === 'hero' && s.rewards
    const saleRate = bonus ? 10 : rate(p.sell, 19)
    let midday = 0,
      room = 0,
      shoulder = 0,
      freeHouse = 0
    for (const hour of f.hours) {
      const price = rate(p.buy, hour.h)
      midday += hour.grid * price
      if (p.hours && price === 0) {
        freeHouse += hour.grid
        room += hour.room
      }
      if (p.id === 'ovo' && (hour.h === 10 || hour.h === 15)) shoulder += hour.room
    }
    // Stop at Free 4's shared threshold. Never assign a price above it.
    // The editor limits house demand to 6 kW over the four hours.
    if (p.id === 'ovo') room = Math.min(room, positive(p.freeWindow.kWh - freeHouse))
    const inWindow = s.grid && s.free ? Math.min(f.homeInput - f.solarInput, room) : 0
    let input = f.solarInput + inWindow,
      outside = 0,
      paid = 0
    // On a repeating day a 4–6 am charge is carried to the next peak.
    // Overnight use ends at 4 am. No paid energy is bought for export.
    function topUp(price, room) {
      if (!s.grid || s.strategy === 'simple') return
      const peak = price < peakRate * efficiency ? f.peak : 0
      const night = peak === f.peak && price < nightRate * efficiency ? f.night : 0
      const add = Math.min(
        room,
        positive(f.homeInput - input),
        positive((peak + night) / efficiency - input),
      )
      input += add
      outside += add
      paid += add * price
    }
    if (p.id === 'ovo') topUp(p.topup, shoulder)
    topUp(nightRate, 2 * Math.min(6, s.inverter))
    const delivered = input * efficiency
    const peakUsed = Math.min(f.peak, delivered)
    const peak = positive(s.usage - peakUsed) * peakRate
    const ordinary = midday + positive(4 - (delivered - peakUsed)) * nightRate

    // Evenly serve the 4–8 pm load. Only assume the reward on days with
    // no evening imports, avoiding the unconfirmed 0.03 kWh boundary.
    const reward = p.id === 'hero' && s.reward && s.usage - peakUsed < 1e-8 ? s.hit : 0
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
    const evening =
      sold === 0 ? 0 : bonus ? Math.min(15, sold) * 10 + positive(sold - 15) * 2 : sold * saleRate
    const net =
      daytime === null ? null : p.supply + ordinary + peak + paid - reward - daytime - evening
    return {
      supply: p.supply,
      ordinary,
      peak,
      paid,
      reward,
      daytime,
      evening,
      net,
      inWindow,
      outside,
      freeHouse,
      sold,
      daytimeKWh,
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

  return { adelaide, season, cost, count, efficiency, day }
})()
