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

/** Unlisted hours belong to one plan and track. A disputed listing still has known hours. */
export function priceTracks(bands: PriceBand[]) {
  return (['buy', 'sell'] as const).flatMap((track) => {
    const periods = bands.filter((band) => band.track === track)
    if (!periods.length) return []
    return [{ label: track === 'buy' ? 'Buy' : 'Sell', periods, gaps: gaps(periods) }]
  })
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
