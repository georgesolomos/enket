import type { Meta, StoryObj } from '@storybook/svelte-vite'
import RateField from '../site/ui/RateField.svelte'

const meta = {
  title: 'Components/Rate field',
  component: RateField,
  parameters: { layout: 'centered' },
  argTypes: { value: { control: 'text' }, invalid: { control: 'boolean' } },
} satisfies Meta<typeof RateField>
export default meta
type Story = StoryObj<typeof meta>
export const DailySupply: Story = { args: { name: 'supplyAUD', value: '1.2345' } }
export const Ordinary: Story = { args: { name: 'usageAUDPerKWh', value: '0.30' } }
export const Evening: Story = { args: { name: 'peakAUDPerKWh' } }
export const SolarCredit: Story = { args: { name: 'directAUDPerKWh' } }
export const InvalidPurchase: Story = {
  args: { name: 'usageAUDPerKWh', value: '0', invalid: true },
}
