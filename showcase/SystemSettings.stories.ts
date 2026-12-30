import type { Meta, StoryObj } from '@storybook/svelte-vite'
import SystemSettings from '../site/ui/SystemSettings.svelte'
import ResizeBattery from './ResizeBattery.svelte'

const meta = {
  title: 'Components/System settings',
  component: SystemSettings,
  args: { open: true, solar: true, battery: true },
  argTypes: { value: { control: false } },
} satisfies Meta<typeof SystemSettings>
export default meta
type Story = StoryObj<typeof meta>
export const SolarAndBattery: Story = {}
export const Collapsed: Story = { args: { open: false } }
export const BatteryOnly: Story = { args: { solar: false } }
export const SolarOnly: Story = { args: { battery: false } }
export const Neither: Story = { args: { battery: false, solar: false } }
export const ZeroExport: Story = { args: { value: { minimumPercent: 20, exportLimitKW: 0 } } }
export const Resize: Story = { render: (props) => ({ Component: ResizeBattery, props }) }
