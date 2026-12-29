import type { Meta, StoryObj } from '@storybook/svelte-vite'
import PlanSearch from '../site/ui/PlanSearch.svelte'

const meta = {
  title: 'Components/Plan search',
  component: PlanSearch,
  parameters: { layout: 'centered' },
  argTypes: { value: { control: false }, result: { control: false } },
} satisfies Meta<typeof PlanSearch>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = {}
export const PlanName: Story = {
  args: { value: 'Sun Saver', result: { search: 'Sun Saver', matches: 1 } },
}
export const Retailer: Story = {
  args: { value: 'Example Energy', result: { search: 'Example Energy', matches: 3 } },
}
export const PlanId: Story = { name: 'Plan ID', args: { value: '00001234@EXAMPLE' } }
export const NoMatches: Story = {
  args: { value: 'Late sunshine', result: { search: 'Late sunshine', matches: 0 } },
}
