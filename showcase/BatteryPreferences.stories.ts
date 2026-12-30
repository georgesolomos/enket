import type { Meta, StoryObj } from '@storybook/svelte-vite'
import { preset, defaults } from '../site/ui/preferences.ts'
import BatteryPreferences from '../site/ui/BatteryPreferences.svelte'

const meta = {
  title: 'Components/Battery preferences',
  component: BatteryPreferences,
  argTypes: { value: { control: false } },
  args: { solar: true, battery: true, open: true },
} satisfies Meta<typeof BatteryPreferences>
export default meta
type Story = StoryObj<typeof meta>
export const SolarAndBattery: Story = {}
export const Collapsed: Story = { args: { open: false } }
export const FreeHoursOnly: Story = {
  args: { value: { ...defaults, routine: 'custom', grid: 'free', share: 100 } },
}
export const BatteryOnly: Story = { args: { solar: false } }
export const NoChargingSource: Story = {
  args: { solar: false, value: { ...defaults, routine: 'custom', grid: 'never' } },
}
export const DirectExportsOnly: Story = {
  args: { value: { ...defaults, routine: 'custom', share: 0 } },
}
export const SetAndForget: Story = { args: { value: preset('set-and-forget') } }
export const KeepControl: Story = { args: { value: { ...defaults, control: 'decline' } } }
export const Custom: Story = {
  args: { value: { ...defaults, routine: 'custom', grid: 'free', share: 25 } },
}
