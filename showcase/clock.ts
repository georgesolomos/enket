import { examples } from './generated/cases.ts'
import { batteryRates, solarRates } from './rates.ts'
import type { PriceBand } from '../site/ui/prices.ts'

// Keep the isolated examples on the same schedules as the comparison rows.
const solar = Object.values(examples.solar.balanced.versions).find(
  (row) => row.facts.kind === 'recurring' && row.facts.schedule?.stored,
)
const winter = Object.values(examples.winter.balanced.versions).find((row) =>
  row.winter?.effort.includes('paid-refill'),
)
const disputed = Object.values(examples.disputed.versions).find((row) => row.datedExamples)
if (!solar || !winter || !disputed) throw Error('Missing clock example')

export const buyAndSell = solarRates(solar)
export const buy = buyAndSell.filter((band) => band.track === 'buy')
export const withGaps = batteryRates(winter)
export const disputedHours = batteryRates(disputed)
export const overnight: PriceBand[] = [
  { track: 'buy', from: '21:00', until: '05:00', priceAUDPerKWh: '0.22' },
]
