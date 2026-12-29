import type { Meta, StoryObj } from '@storybook/svelte-vite'
import CostDisplay from '../site/ui/CostDisplay.svelte'

const meta = {
  title: 'Components/Cost display',
  component: CostDisplay,
  parameters: { layout: 'centered' },
  argTypes: {
    period: { control: 'inline-radio', options: ['summer', 'winter', 'annual'] },
    estimate: { control: false },
    inTable: { control: false },
  },
  args: { period: 'annual' },
} satisfies Meta<typeof CostDisplay>
export default meta
type Story = StoryObj<typeof meta>
export const AnnualCost: Story = { args: { estimate: { status: 'indicative', value: '1217.35' } } }
export const SummerCredit: Story = {
  args: { period: 'summer', estimate: { status: 'indicative', value: '-1.99' } },
}
export const KnownZero: Story = {
  args: { period: 'winter', estimate: { status: 'indicative', value: '0' } },
}
export const SmallCharge: Story = {
  args: { period: 'winter', estimate: { status: 'indicative', value: '0.003' } },
}
export const SmallCredit: Story = {
  args: { period: 'summer', estimate: { status: 'indicative', value: '-0.003' } },
}
export const MissingCredit: Story = {
  args: { estimate: { status: 'held', reasons: ['export-price'] } },
}
export const NoEstimate: Story = { args: { estimate: null } }
