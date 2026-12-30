import type { Meta, StoryObj } from '@storybook/svelte-vite'
import BatteryPreferences from '../site/ui/BatteryPreferences.svelte'

const meta = {
  title: 'Components/Battery preferences',
  component: BatteryPreferences,
  args: { solar: true, battery: true, strategy: 'balanced', open: true },
} satisfies Meta<typeof BatteryPreferences>
export default meta
type Story = StoryObj<typeof meta>
export const SolarAndBattery: Story = {}
export const Collapsed: Story = { args: { open: false } }
export const FreeHoursOnly: Story = { args: { grid: 'free', strategy: 'maximise-earnings' } }
export const BatteryOnly: Story = { args: { solar: false } }
export const NoChargingSource: Story = { args: { solar: false, grid: 'never' } }
export const DirectExportsOnly: Story = { args: { sell: false } }
export const SetAndForget: Story = { args: { strategy: 'set-and-forget' } }
export const KeepControl: Story = { args: { vpp: 'allow', retailerControl: 'decline' } }
