import type { Meta, StoryObj } from '@storybook/svelte-vite'
import { examples } from './generated/cases.ts'
import Comparison from './Comparison.svelte'

const meta = {
  id: 'plan-comparison',
  title: 'Examples/Plan comparison',
  parameters: { layout: 'fullscreen' },
  component: Comparison,
  argTypes: { scenario: { control: false }, initial: { control: false } },
} satisfies Meta<typeof Comparison>
export default meta
type Story = StoryObj<typeof meta>
export const SolarAndBattery: Story = { args: { scenario: 'solar' } }
export const Winter: Story = { args: { scenario: 'winter' } }
export const DisputedTimer: Story = { args: { scenario: 'disputed' } }
export const AgainstCurrent: Story = {
  args: {
    scenario: 'solar',
    initial: Object.values(examples.solar.balanced.versions).find(
      (row) => row.label === 'Sun Saver',
    )!.facts.key,
  },
}

export const PaymentDiscounts: Story = {
  args: {
    scenario: 'payment',
    initial: Object.values(examples.payment.versions).find((row) => row.label === 'Base')!.facts
      .key,
  },
}

export const WithoutCurrentPlan: Story = { args: { scenario: 'filters' } }
export const QuickFilters: Story = {
  args: {
    scenario: 'filters',
    initial: Object.values(examples.filters.versions).find((r) => r.label === 'Base')!.facts.key,
  },
}
