import type { Meta, StoryObj } from '@storybook/svelte-vite'
import { tick } from 'svelte'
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
export const CostBySeason: Story = {
  args: { scenario: 'filters' },
  async play({ canvas }) {
    const chart = await canvas.findByRole('region', { name: 'Cost by season' })
    chart.scrollIntoView({ block: 'center' })
  },
}
export const QuickFilters: Story = {
  args: {
    scenario: 'filters',
    initial: Object.values(examples.filters.versions).find((r) => r.label === 'Base')!.facts.key,
  },
}

// Open review examples through the same shortlist controls as a first visit.
function shortlist(
  names: string[],
  view: 'list' | 'comparison' = 'comparison',
): NonNullable<Story['play']> {
  return async ({ canvasElement }) => {
    for (const name of names) {
      canvasElement
        .querySelector<HTMLButtonElement>('[aria-label="Shortlist ' + name + '"]')!
        .click()
      await tick()
    }
    const filters = canvasElement.querySelectorAll<HTMLButtonElement>('.filters button')
    Array.from(filters)
      .find((button) => button.textContent.includes('Shortlist ·'))!
      .click()
    await tick()
    if (view === 'list') {
      canvasElement.scrollIntoView()
      return
    }
    canvasElement.querySelector<HTMLButtonElement>('button.compare')!.click()
    await tick()
  }
}

export const BatteryRoutines: Story = {
  args: { scenario: 'filters' },
  play: shortlist(['Base', 'Reward', 'Discount'], 'list'),
}

export const HeadToHead: Story = {
  args: { scenario: 'filters' },
  play: shortlist(['Export', 'Reward']),
}
export const FourPlans: Story = {
  args: { scenario: 'filters' },
  async play(context) {
    // Managed has no comparable purchase schedule. Include unclassified rates in this review.
    const household = context.canvas.getByRole('button', { name: 'Household settings' })
    household.click()
    await tick()
    context.canvas.getByRole('radio', { name: 'Any' }).click()
    await tick()
    household.click()
    await tick()
    await shortlist(['Export', 'Reward', 'Discount', 'Managed'])(context)
  },
}
