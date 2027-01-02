import { circuitWarning, sumoIncome, tangoMeter } from '../../src/national/terms.ts'
import type { Day, Row, Season } from '../model.ts'
import { energy } from '../format.ts'
import { priceTracks } from './clock.ts'
import { chargingSteps } from './charging.ts'
import { lineAmount, participation, storedCreditNote, type DetailHome } from './details.ts'
import { cents, describePrice, type PriceBand } from './prices.ts'
import { shortlistCost } from './shortlist.ts'

type Home = Pick<DetailHome, 'solar' | 'battery'>
type Charges = NonNullable<Row['annualBreakdownAUD']>
export type Line = { label: string; values: string[]; subtotal?: boolean }
const unavailable = 'Unavailable'

/** Charges are positive, and discounts, rewards, and exports are deductions.
 * Only an absent benefit gets a dash. A zero result is still a price. */
export function yearlyLines(rows: Row[], solar: boolean) {
  function line(label: string, field: keyof Charges, kind: 'charge' | 'credit'): Line {
    const values = rows.map(({ facts, annualBreakdownAUD: bill }) => {
      if (!bill || facts.kind !== 'recurring') return unavailable
      if (field === 'reward' && !facts.reward) return '—'
      if (
        field === 'discount' &&
        !facts.payment &&
        !facts.automatic?.guaranteed &&
        !facts.schedule?.rebate
      )
        return '—'
      return lineAmount(bill[field], kind)
    })
    return { label, values }
  }
  const lines = [
    line('Supply charges', 'supply', 'charge'),
    line('Electricity bought', 'purchases', 'charge'),
  ]
  const guaranteed = rows.some(
    (r) =>
      r.facts.kind === 'recurring' && (r.facts.automatic?.guaranteed || r.facts.schedule?.rebate),
  )
  const payment = guaranteed || rows.some((r) => r.facts.kind === 'recurring' && r.facts.payment)
  const reward = rows.some((r) => r.facts.kind === 'recurring' && r.facts.reward)
  if (solar || payment || reward)
    lines.push({
      ...line(payment ? 'Before discounts and credits' : 'Before credits', 'gross', 'charge'),
      subtotal: true,
    })
  if (payment) lines.push(line(guaranteed ? 'Discount' : 'Payment discount', 'discount', 'credit'))
  if (solar) lines.push(line('Export credits', 'exports', 'credit'))
  if (reward) lines.push(line('Evening reward', 'reward', 'credit'))
  // Use the worker's net even when rounded lines differ by a cent.
  lines.push({
    label: 'Net for the year',
    values: rows.map((row) => shortlistCost(row.annualAUD, 'annual').text),
    subtotal: true,
  })
  return lines
}

function allowance(band: PriceBand) {
  if (band.uncapped) return 'No cap'
  const tier = band.tier
  if (tier?.firstKWh == null) return 'Unknown'
  const tail =
    tier.excessAUDPerKWh === null
      ? 'excess unknown'
      : 'then ' + cents(tier.excessAUDPerKWh) + '/kWh'
  return tier.firstKWh + ' kWh' + (tier.shared ? ' shared' : '') + ', ' + tail
}

/** Match each allowance to its own window, including household-only prices. */
export function freeWindow(bands: PriceBand[]) {
  const windows = bands.filter(
    (b) => b.track === 'buy' && !!b.priceAUDPerKWh?.trim() && Number(b.priceAUDPerKWh) === 0,
  )
  const date = bands.find((b) => b.track === 'buy' && b.exampleDate)?.exampleDate
  if (!windows.length)
    return date
      ? { hours: 'Varies · none on ' + date, allowance: 'Check other dates' }
      : { hours: 'Not listed', allowance: 'Not listed' }
  const time = (b: PriceBand) => b.from + '–' + b.until
  return {
    hours:
      (date ? 'Varies · ' + date + ' · ' : '') +
      windows.map((b) => time(b) + (b.houseOnly ? ' · household only' : '')).join('\n'),
    allowance: windows
      .map((b) => (windows.length > 1 ? time(b) + ' · ' : '') + allowance(b))
      .join('\n'),
  }
}

/** Show each export window once, retaining any distinct battery-only terms. */
function sellRates(bands: PriceBand[], varies: boolean) {
  const tracks = priceTracks(bands)
  const sell = tracks.find((track) => track.label === 'Sell')
  const stored = tracks.find((track) => track.label === 'Stored')
  const rates = [...(sell?.periods ?? []), ...(stored?.periods ?? [])]
  const first = rates[0]
  const lines: string[] = []
  if (!rates.some((rate) => !rate.stored)) lines.push('Unknown')
  if (
    first &&
    rates.every(
      (b) =>
        !b.stored &&
        !b.exampleDate &&
        !b.tier &&
        !b.uncapped &&
        b.priceAUDPerKWh === first.priceAUDPerKWh,
    )
  ) {
    lines.push(first.priceAUDPerKWh === null ? 'Unknown' : cents(first.priceAUDPerKWh) + '/kWh')
  } else {
    for (const rate of rates.sort((a, b) => a.from.localeCompare(b.from)))
      lines.push(describePrice(rate) + (rate.stored ? ' · Battery only' : ''))
  }
  if (varies && !bands.some((b) => b.stored)) lines.push('Battery rates vary · check other dates')
  return lines.join('\n')
}

// Preserve the distinction between an assumed sale, an excluded credit,
// and an unpriced offer. The presence of a timer cannot grant access.
function batteryBenefits(row: Row) {
  const notes = row.checks.filter((check) =>
    /^(Excluded (?:\$|event credits|\d+¢)|Assumes self-scheduled exports |Direct solar and stored solar share )/.test(
      check,
    ),
  )
  if (row.facts.signUp?.includes('VPP consent'))
    notes.unshift('Sign-up requires VPP consent. Connection needs inverter details.')
  const stored = storedCreditNote(row)
  if (stored) notes.unshift(stored)
  return notes.join('\n')
}

/** Compare listed rates independently of the chosen charging routine. */
export function featureLines(rows: Row[], home: Home, prices: (row: Row) => PriceBand[]): Line[] {
  const offers = rows.map((row) => {
    const bands = prices(row)
    const schedule = row.facts.kind === 'recurring' ? row.facts.schedule : undefined
    const reward = row.facts.kind === 'recurring' && row.facts.reward
    return {
      ...freeWindow(bands),
      sell: sellRates(bands, home.battery && !!schedule?.stored?.periods.length),
      reward: reward
        ? cents(reward.noEveningImportsAUD) +
          (reward.hourly
            ? ' per day below 0.03 kWh of grid imports each hour, 6–9 pm local time'
            : ' per qualifying day')
        : 'Not listed',
      vpp: participation(row.facts.vpp),
      control: participation(row.facts.retailerControl),
      benefits: batteryBenefits(row),
    }
  })
  function line(label: string, field: keyof (typeof offers)[number]) {
    return { label, values: offers.map((offer) => offer[field]) }
  }
  const lines = [line('Free hours', 'hours'), line('Daily allowance', 'allowance')]
  if (rows.some((row) => circuitWarning(row.checks)))
    lines.push({
      label: 'Circuit fee',
      values: rows.map((row) => circuitWarning(row.checks) ?? 'See plan details'),
    })
  for (const [label, warning] of [
    ['Meter fee', tangoMeter],
    ['Export income', sumoIncome],
  ] as const) {
    if (rows.some((row) => row.checks.includes(warning)))
      lines.push({
        label,
        values: rows.map((row) => (row.checks.includes(warning) ? warning : 'See plan details')),
      })
  }
  if (home.solar) lines.push(line('Sell', 'sell'))
  if (rows.some((r) => r.facts.kind === 'recurring' && r.facts.reward))
    lines.push(line('Evening reward', 'reward'))
  if (home.battery) {
    lines.push(line('Virtual power plant', 'vpp'))
    if (rows.some((row) => row.facts.retailerControl !== 'not-indicated'))
      lines.push(line('Retailer control', 'control'))
    if (offers.some((offer) => offer.benefits))
      lines.push({
        label: 'Battery credits',
        values: offers.map((offer) => offer.benefits || 'Check plan details'),
      })
  }
  return lines
}

/** A timer may run only occasionally. Read exact seasonal effort before
 * rounding quantities, and never suggest a routine for a blocked plan. */
export function actionFor(
  row: Pick<Row, 'annualAUD' | 'blocks'> & {
    summer?: Pick<Day, 'effort'> | undefined
    winter?: Pick<Day, 'effort'> | undefined
  },
  action: string,
) {
  if (row.blocks.length || row.annualAUD.status === 'held' || !row.summer || !row.winter)
    return unavailable
  const summer = row.summer.effort.includes(action)
  const winter = row.winter.effort.includes(action)
  if (summer && winter) return 'Both seasons'
  if (summer) return 'Summer only'
  if (winter) return 'Winter only'
  return 'No'
}

/** Compare the actions the household would take, independently of the listed offers. */
export function routineLines(rows: Row[], home: Home): Line[] {
  const lines: Line[] = []
  function add(label: string, action: string) {
    lines.push({ label, values: rows.map((row) => actionFor(row, action)) })
  }
  if (home.battery) {
    add('Charge in free hours', 'free-refill')
    if (
      rows.some(
        (row) =>
          row.summer?.effort.includes('paid-refill') || row.winter?.effort.includes('paid-refill'),
      )
    )
      add('Schedule paid top-ups', 'paid-refill')
    if (home.solar) add('Sell stored solar', 'stored-sale')
  }
  if (rows.some((r) => r.facts.kind === 'recurring' && r.facts.reward))
    add('Avoid evening grid use for reward', 'avoid-evening-imports')
  return lines
}

/** Explain a typical day in either season using the same quantities and
 * the exact plan’s modelled windows. No timer on a held day. */
export function seasonalLines(rows: Row[], home: Home, period: Season) {
  const lines: Line[] = []
  function add(label: string, read: (day: Day, row: Row) => string) {
    const values = rows.map((row) => {
      const day = row[period]
      if (!day || day.netAUD.status !== 'indicative' || row.blocks.length) return unavailable
      return read(day, row)
    })
    lines.push({ label, values })
  }
  add('Home in free hours', (day) => energy(day.freeHouseKWh))
  if (home.battery)
    add('Grid charging', (_, row) => {
      const bands = row.timeline.find((t) => t.period === period)?.bands ?? []
      const steps = chargingSteps(bands)
      if (!steps.length) return 'No top-up'
      return steps
        .map((step) => {
          const kind = step.action === 'free-refill' ? 'Free' : 'Paid'
          return kind + ' · ' + energy(step.kWh) + ' at ' + step.from + '–' + step.until
        })
        .join('\n')
    })
  add('Evening purchases', (day) => energy(day.peakKWh))
  if (home.solar) add('Direct solar exports', (day) => energy(day.directSolarKWh))
  if (home.solar && home.battery) add('Stored solar sold', (day) => energy(day.storedSolarKWh))
  return lines
}
