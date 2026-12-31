import type { Meta, StoryObj } from '@storybook/svelte-vite'
import RateFilter from '../site/ui/RateFilter.svelte'

const meta = {
  title: 'Components/Rate filter',
  component: RateFilter,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof RateFilter>
export default meta
type Story = StoryObj<typeof meta>
export const AllRates: Story = {}
export const TimeOfUse: Story = { args: { rates: 'timed' } }
export const SingleRate: Story = { args: { rates: 'single' } }
