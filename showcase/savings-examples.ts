import { savingFor, savingsSummary } from '../site/ui/savings.ts'
import type { HouseholdRates } from '../site/ui/household.ts'
import { compare } from './savings.ts'
import { examples } from './generated/cases.ts'

const solar = Object.values(examples.solar.balanced.versions)
const winter = Object.values(examples.winter.balanced.versions)
const sun = solar.find((row) => row.label === 'Sun Saver')!.facts.key
const steady = winter.find((row) => row.label === 'Steady')!.facts.key
// The 24 kWh cap is never exceeded here. A known excess price lets the
// household enter matching terms and then isolate a tiny supply difference.
function bill(supplyAUD: string): HouseholdRates {
  return {
    name: 'My bill',
    postcode: '5000',
    distributor: 'Example network',
    supplyAUD,
    usageAUDPerKWh: '0.31',
    directAUDPerKWh: '0.07',
    periods: {
      buy: [
        { from: '00:00', until: '06:00', days: 'daily', price: '0.18' },
        {
          from: '11:00',
          until: '15:00',
          days: 'daily',
          price: '0',
          allowance: { firstKWh: 24, excess: '0.31' },
        },
        { from: '16:00', until: '20:00', days: 'daily', price: '0.36' },
      ],
      sell: [],
    },
  }
}
function summary(model: ReturnType<typeof compare>, label: string) {
  const row = Object.values(model.versions).find((row) => row.label === label)!
  return savingsSummary(model, row)!
}
const timed = compare('winter', 'balanced', steady)
export const current = savingFor(timed.reference!, timed.versions[steady]!)
export const topUp = summary(timed, 'Timed')
export const close = summary(compare('winter', 'set-and-forget', steady), 'Timed')
export const reversal = summary(compare('solar', 'maximise-earnings', sun), 'Evening Boost')
export const credits = summary(compare('solar', 'balanced', sun), 'Evening Boost')
export const household = summary(compare('solar', 'balanced', bill('1.20')), 'Sun Saver')
export const tie = summary(compare('solar', 'balanced', bill('1.10')), 'Sun Saver')
export const tiny = summary(compare('solar', 'balanced', bill('1.10000001')), 'Sun Saver')
export const missing = summary(
  compare('solar', 'balanced', { ...bill('1.10'), directAUDPerKWh: undefined }),
  'Sun Saver',
)
