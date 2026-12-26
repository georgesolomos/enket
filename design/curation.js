// Adelaide design exercise. One already-filtered version per plan.
// Read the same seasonal examples as the table, without changing their prices,
// inferring eligibility or treating an unknown annual amount as a disadvantage.
function curatePlans(matches, home) {
  const uses = (r, key) => r.summer[key] > 1e-8 || r.winter[key] > 1e-8
  const kWh = (value) => Number(value.toFixed(2)) + ' kWh'
  const anytime = matches.some((r) => r.p.id === 'flat')
  // Each reason pairs a possible action with its main constraint or alternative.
  // An omission explains why a match stays outside the automatic suggestions.
  function describe(r) {
    const { p, winter } = r
    const sale = uses(r, 'sold')
    const charge = uses(r, 'inWindow')
    const paid = uses(r, 'outside')
    const direct = uses(r, 'daytimeKWh')
    const freeUse = uses(r, 'freeHouse')
    switch (p.family ?? p.id) {
      case 'zerohero':
        if (uses(r, 'reward'))
          return { action: 'Avoid 6–9 pm imports for a possible $1 a day. Check reward access.' }
        if (sale)
          return { action: 'Shift spare solar to 6–9 pm. Check which evening rate applies.' }
        return { action: 'Move use to noon–3 pm. Check when the free allowance resets.' }
      case 'max':
        if (sale)
          return {
            action: 'Sell at 15¢ in the evening or take 5¢ for direct solar. Check the clock.',
          }
        if (paid) return { action: 'Top up overnight to cover evening use. Check off-peak access.' }
        if (charge)
          return { action: 'Charge from 11 am to 2 pm. Check whether the clock shifts in summer.' }
        if (direct) return { action: 'Export daytime surplus at 5¢. Watch the 3–9 pm peak.' }
        return { action: 'Shift loads to 11 am–2 pm. Power costs more from 3 pm.' }
      case 'free4':
        if (winter.inWindow >= 0.005)
          return {
            action: `Charge ${kWh(winter.inWindow)} free per winter day within the shared 24 kWh limit.`,
          }
        if (charge)
          return { action: 'Charge after the house takes its share of the 24 kWh fair-use limit.' }
        return {
          action: 'Move loads to 11 am–3 pm. Repeated use above 24 kWh risks losing access.',
        }
      case 'sharer':
        if (p.freeWindow.kWh === null)
          return { action: 'Check the noon allowance and excess price before shifting use.' }
        if (uses(r, 'shoulderInput'))
          return {
            action: 'Top up either side of the free window. Imports before noon cost extra.',
          }
        if (charge) return { action: 'Set a noon charging timer. Imports before noon cost extra.' }
        return { action: 'Start flexible loads at noon. The 11 am hour is still paid.' }
      case 'four4free':
        if (sale)
          return {
            action: 'Pair four free hours with 4–11 pm sales. Check the daily export tiers.',
          }
        if (charge)
          return {
            action: 'Share 30 kWh over four hours. Leave enough charge for the 4–11 pm peak.',
          }
        return { action: 'Use up to 30 kWh at midday. Avoid the higher price from 4 pm.' }
      case 'flow-free':
        if (sale)
          return {
            action: 'Get four free hours at up to 8 kWh each. Earn less per sale than Happy Hour.',
          }
        if (charge || freeUse)
          return {
            action: 'Share up to 8 kWh free each hour. Other purchases vary with wholesale prices.',
          }
        return {
          action: 'No free use or evening sales here. Other purchases vary with wholesale prices.',
          omission: '4Free needs a midday import or an evening sale to stand out.',
        }
      case 'happy':
        if (!sale)
          return {
            action: 'No stored solar sales here. Daytime exports earn 0¢.',
            omission: 'Happy Hour needs evening sales to earn a credit.',
          }
        return { action: 'Sell at 35¢ for the first 15 kWh, then 10¢. No free refill.' }
      case 'earner':
      case 'agl': {
        const daytime = p.quote
        if (sale)
          return {
            action: daytime
              ? 'Sell at 26¢ after covering home use. Peak purchases continue until 1 am.'
              : 'Cover the 5–9 pm peak first, then sell spare solar at 27¢.',
          }
        if (paid) {
          if (daytime && winter.shoulderInput >= 0.005)
            return {
              action: `In winter, top up ${kWh(winter.shoulderInput)} between 10 am and 3 pm after home use.`,
            }
          if (!daytime && winter.outside >= 0.005)
            return {
              action: `In winter, top up ${kWh(winter.outside)} overnight for the 5–9 pm peak.`,
            }
          if (daytime && uses(r, 'shoulderInput'))
            return { action: 'Top up at 10 am–3 pm. Heating leaves less room for charging.' }
          return {
            action: daytime
              ? 'Top up overnight for home use. Peak purchases continue until 1 am.'
              : 'Top up overnight to cover the 5–9 pm peak. Other hours cost less.',
          }
        }
        if (!home.solar)
          return {
            action: 'No paid top-ups here. Grid energy stays at home.',
            omission: 'Without solar, battery export plans need useful paid top-ups to stand out.',
          }
        return {
          action: daytime
            ? 'Move use to 10 am–3 pm. Peak prices return at 3 pm and run until 1 am.'
            : 'Shift use outside the short 5–9 pm peak. Daytime exports earn 2¢.',
        }
      }
      case 'flat':
        return {
          action: direct
            ? 'Buy at one rate all day and earn 3¢ for direct solar. Check tariff access.'
            : 'Buy at any time. Shifting use to off-peak hours won’t cut the rate.',
        }
      case 'standing':
        if (!direct && anytime)
          return {
            action: 'Buy at one rate all day. There is no off-peak discount.',
            omission: 'Without exports, one flat plan illustrates anytime use.',
          }
        return {
          action: direct
            ? 'Use solar at home first. Imports have one rate and exports earn 0¢.'
            : 'Buy at one rate all day. There is no off-peak discount.',
        }
      default:
        return {
          action: 'Check the plan terms against your usual hours.',
          omission: 'Review other plans in All matches.',
        }
    }
  }

  // Apply the caps in catalogue order. Display sorting is independent of inclusion.
  const candidates = matches.map((r) => ({ ...r, ...describe(r) }))
  const suggestions = []
  const retailers = new Map()
  for (const r of candidates) {
    if (r.omission) continue
    const count = retailers.get(r.p.brand) ?? 0
    if (count >= 2 || suggestions.length >= 12) continue
    retailers.set(r.p.brand, count + 1)
    suggestions.push(r)
  }
  return { candidates, suggestions }
}
