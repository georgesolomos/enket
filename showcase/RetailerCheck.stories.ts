import type { Meta, StoryObj } from '@storybook/svelte-vite'
import RetailerCheck from '../site/ui/RetailerCheck.svelte'

const meta = {
  title: 'Components/Retailer check',
  component: RetailerCheck,
  parameters: { layout: 'centered', wide: true },
  argTypes: { message: { control: false } },
} satisfies Meta<typeof RetailerCheck>
export default meta
type Story = StoryObj<typeof meta>
export const UnknownExcess: Story = {
  args: { message: 'What rate applies above the shared daily allowance?' },
}
export const DisputedPrice: Story = {
  args: { message: 'Ask the retailer for the price per kWh and the daily limit.' },
}
