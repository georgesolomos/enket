import type { Meta, StoryObj } from '@storybook/svelte-vite'
import { lookup } from './generated/cases.ts'
import SavingsSummary from '../site/ui/SavingsSummary.svelte'
import { topUp, credits, close, reversal, household, tie, missing } from './savings-examples.ts'

const meta = {
  title: 'Components/Savings summary',
  component: SavingsSummary,
  parameters: { layout: 'centered', wide: true },
  argTypes: { summary: { control: false } },
} satisfies Meta<typeof SavingsSummary>
export default meta
type Story = StoryObj<typeof meta>
export const SecondTimer: Story = { args: { summary: topUp } }
export const MiddayOnly: Story = { args: { summary: close } }
export const TwoCredits: Story = { args: { summary: credits } }
export const SeasonalReversal: Story = { args: { summary: reversal } }
export const HouseholdRates: Story = { args: { summary: household } }
export const ExactTie: Story = { args: { summary: tie } }
export const MissingCredit: Story = { args: { summary: missing } }
export const EarlierVersion: Story = { args: { summary: lookup.earlier } }
export const ClosedAlternative: Story = { args: { summary: lookup.closed } }
