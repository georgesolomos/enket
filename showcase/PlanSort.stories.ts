import type { Meta, StoryObj } from '@storybook/svelte-vite'
import PlanSort from '../site/ui/PlanSort.svelte'

const meta = {
  title: 'Components/Plan sort',
  component: PlanSort,
  parameters: { layout: 'centered' },
  argTypes: { value: { control: false } },
} satisfies Meta<typeof PlanSort>
export default meta
type Story = StoryObj<typeof meta>
export const Retailer: Story = {}
export const PlanName: Story = { args: { value: 'name' } }
export const AnnualCost: Story = { args: { value: 'annual' } }
export const SummerCost: Story = { args: { value: 'summer' } }
export const WinterCost: Story = { args: { value: 'winter' } }
