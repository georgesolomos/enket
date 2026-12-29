import type { Meta, StoryObj } from '@storybook/svelte-vite'
import PriceClock from './PriceClock.svelte'
import { buy, buyAndSell, disputedHours, overnight, withGaps } from './clock.ts'

const meta = {
  title: 'Components/Timeline',
  component: PriceClock,
  parameters: { layout: 'centered', wide: true },
  argTypes: { bands: { control: false } },
} satisfies Meta<typeof PriceClock>
export default meta
type Story = StoryObj<typeof meta>
export const Buy: Story = { args: { bands: buy } }
export const BuyAndSell: Story = { args: { bands: buyAndSell } }
export const Gaps: Story = { args: { bands: withGaps } }
export const DisputedHours: Story = { args: { bands: disputedHours } }
export const AcrossMidnight: Story = { args: { bands: overnight } }
