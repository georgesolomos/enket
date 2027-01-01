import { priceUnits } from '../../src/billing/money.ts'
import { priceStyle, type PriceBand } from './prices.ts'

const day = 24 * 60
type Range = [number, number]

function minute(time: string) {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
}

function time(minutes: number) {
  const hour = Math.floor(minutes / 60)
  return String(hour).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}

/** Split a local overnight window for drawing, keeping its original hours for speech. */
export function segments(band: PriceBand): Range[] {
  const start = minute(band.from)
  const end = minute(band.until)
  if (start < end) return [[start, end]]
  if (end === 0) return [[start, day]]
  return [
    [0, end],
    [start, day],
  ]
}

function gaps(periods: PriceBand[]) {
  const hours: string[] = []
  let cursor = 0
  for (const [start, end] of periods.flatMap(segments).sort(([a], [b]) => a - b)) {
    if (start > cursor) hours.push(time(cursor) + '–' + time(start))
    cursor = Math.max(cursor, end)
  }
  if (cursor < day) hours.push(time(cursor) + '–24:00')
  return hours
}

function samePrice(a: string | null, b: string | null) {
  return a !== null && b !== null && priceUnits(a) === priceUnits(b)
}

// Equal headline prices alone cannot establish a shared allowance.
function sameCredit(direct: PriceBand, stored: PriceBand) {
  if (direct.exampleDate !== stored.exampleDate || direct.uncapped !== stored.uncapped) return false
  if (!samePrice(direct.priceAUDPerKWh, stored.priceAUDPerKWh)) return false
  const a = direct.tier,
    b = stored.tier
  if (!a || !b) return !a && !b
  return (
    a.shared &&
    b.shared &&
    a.firstKWh !== null &&
    a.firstKWh === b.firstKWh &&
    samePrice(a.excessAUDPerKWh, b.excessAUDPerKWh)
  )
}

type Track = { label: 'Buy' | 'Sell' | 'Stored'; periods: PriceBand[]; batteryHours?: string }

function exportTracks(sell: PriceBand[]): Track[] {
  const direct = sell.filter((b) => !b.stored)
  const stored = sell.filter((b) => b.stored)
  if (!stored.length) return [{ label: 'Sell', periods: sell }]

  const hours = direct.flatMap((band) =>
    segments(band).map(([from, until]) => ({ from, until, band })),
  )
  const covered = stored.every((band) =>
    segments(band).every(([start, end]) =>
      hours.some(
        ({ from, until, band: solar }) => from <= start && until >= end && sameCredit(solar, band),
      ),
    ),
  )
  if (covered) {
    const batteryHours = stored.map((b) => b.from + '–' + b.until).join(', ')
    return [{ label: 'Sell', periods: direct, batteryHours }]
  }
  const overlap = stored
    .flatMap(segments)
    .some(([start, end]) => hours.some(({ from, until }) => from < end && until > start))
  if (!overlap) return [{ label: 'Sell', periods: sell }]
  return [
    { label: 'Sell', periods: direct },
    { label: 'Stored', periods: stored },
  ]
}

/** Draw matching export credits once. Keep battery eligibility hours for the plan details. */
export function priceTracks(bands: PriceBand[]) {
  const buy = bands.filter((b) => b.track === 'buy')
  const sell = bands.filter((b) => b.track === 'sell')
  const lines: Track[] = [{ label: 'Buy', periods: buy }, ...exportTracks(sell)]
  return lines
    .filter((line) => line.periods.length)
    .map((line) => ({ ...line, gaps: gaps(line.periods) }))
}

const labels = [
  ['free', 'Free'],
  ['low', 'Low'],
  ['ordinary', 'Ordinary'],
  ['peak', 'Peak'],
  ['boost', 'Export boost'],
  ['gap', 'No rate shown'],
  ['missing', 'Price unconfirmed'],
] as const

/** Build one key for all visible tracks. Do not imply a price unit for unconfirmed hours alone. */
export function priceLegend(schedules: PriceBand[][]) {
  const styles = new Set<(typeof labels)[number][0]>()
  let priced = false
  for (const { periods, gaps } of schedules.flatMap(priceTracks)) {
    if (gaps.length) styles.add('gap')
    for (const band of periods) {
      styles.add(priceStyle(band))
      if (band.priceAUDPerKWh !== null) priced = true
    }
  }
  return { priced, items: labels.filter(([style]) => styles.has(style)) }
}
