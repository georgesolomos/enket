import type { Meta, StoryObj } from '@storybook/svelte-vite'
import PlanCosts from '../site/ui/PlanCosts.svelte'

const meta = {
  title: 'Components/Plan costs',
  component: PlanCosts,
  parameters: { layout: 'centered' },
  argTypes: {
    summer: { control: false },
    winter: { control: false },
    annual: { control: false },
    inTable: { control: false },
  },
  args: {
    summer: { status: 'indicative', value: '-1.99' },
    winter: { status: 'indicative', value: '1.50' },
    annual: { status: 'indicative', value: '-87.22' },
  },
} satisfies Meta<typeof PlanCosts>
export default meta
type Story = StoryObj<typeof meta>
export const SeasonalCredit: Story = {}
export const PartialYear: Story = { args: { annual: { status: 'held', reasons: ['offer-end'] } } }
export const MissingSupply: Story = {
  args: {
    summer: { status: 'held', reasons: ['missing-supply'] },
    winter: { status: 'held', reasons: ['missing-supply'] },
    annual: { status: 'held', reasons: ['missing-supply', 'export-price'] },
  },
}
