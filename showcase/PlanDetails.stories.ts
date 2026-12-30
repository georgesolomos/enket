import type { Meta, StoryObj } from '@storybook/svelte-vite'
import PlanDetails from '../site/ui/PlanDetails.svelte'
import { examples, features, simpleHome, simpleVersions } from './generated/cases.ts'
import { otherRoutine } from './routines.ts'
import { guideFor } from './plan-guide.ts'
import { batteryRates, solarRates } from './rates.ts'
import type { Row } from '../site/model.ts'
import type { DetailHome } from '../site/ui/details.ts'
import type { Query } from '../src/national/request.ts'

const meta = {
  title: 'Components/Plan details',
  component: PlanDetails,
  argTypes: {
    row: { control: false },
    guide: { control: false },
    bands: { control: false },
    home: { control: false },
  },
} satisfies Meta<typeof PlanDetails>
export default meta
type Story = StoryObj<typeof meta>

function details(
  rows: Row[],
  id: string,
  home: DetailHome,
  strategy: Query['strategy'] = 'balanced',
  alternatives?: Record<string, Row>,
): Story {
  const row = rows.find((r) => r.facts.planId === id)
  if (!row) throw Error('Missing plan details example')
  const bands =
    row.facts.kind === 'recurring' && row.facts.schedule ? solarRates(row) : batteryRates(row)
  return {
    args: { row, bands, home, guide: guideFor(row, home, strategy, alternatives?.[row.facts.key]) },
  }
}
function plan(scenario: 'solar' | 'winter', id: string, strategy: Query['strategy'] = 'balanced') {
  const model = examples[scenario][strategy]
  return details(
    Object.values(model.versions),
    id,
    model.assumptions,
    strategy,
    examples[scenario][otherRoutine(strategy)].versions,
  )
}
export const EveningBoost = plan('solar', 'Evening Boost')
export const DirectExports = plan('solar', 'Sun Saver')
export const NoEveningSales = plan('solar', 'Evening Boost', 'set-and-forget')
export const SecondTimer = plan('winter', 'Timed')
export const MiddayOnly = plan('winter', 'Timed', 'set-and-forget')
export const Steady = plan('winter', 'Steady')
export const RetailerControl = details(features.rows, 'MANAGED1@EME', features.assumptions)
export const EveningReward = details(features.rows, 'REWARD1@EME', features.assumptions)
export const PaymentDiscount = details(features.rows, 'DISCOUNT1@EME', features.assumptions)
export const MissingCredit = details(Object.values(simpleVersions), 'Flat', simpleHome)
export const DisputedHours = details(
  Object.values(examples.disputed.versions),
  'TIMER',
  examples.disputed.assumptions,
)
