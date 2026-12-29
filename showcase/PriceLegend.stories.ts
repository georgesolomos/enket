import type { Meta, StoryObj } from '@storybook/svelte-vite'
import PriceLegend from '../site/ui/PriceLegend.svelte'
import { buy, buyAndSell, disputedHours, withGaps } from './clock.ts'

const meta = {
  title: 'Components/Price legend',
  component: PriceLegend,
  parameters: { layout: 'centered', wide: true },
  argTypes: { schedules: { control: false } },
} satisfies Meta<typeof PriceLegend>
export default meta
type Story = StoryObj<typeof meta>
export const Buy: Story = { args: { schedules: [buy] } }
export const BuyAndSell: Story = { args: { schedules: [buyAndSell] } }
export const Gaps: Story = { args: { schedules: [withGaps] } }
export const DisputedHours: Story = { args: { schedules: [disputedHours] } }
export const MultiplePlans: Story = { args: { schedules: [withGaps, disputedHours] } }
