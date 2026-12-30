import type { Meta, StoryObj } from '@storybook/svelte-vite'
import HouseholdUsage from '../site/ui/HouseholdUsage.svelte'
import { defaultUsage } from '../site/ui/usage.ts'
import { examples } from './generated/cases.ts'

const solar = examples.solar.balanced.profile
const meta = {
  title: 'Components/Household usage',
  component: HouseholdUsage,
  args: { open: true },
  argTypes: { solar: { control: false }, value: { control: false } },
} satisfies Meta<typeof HouseholdUsage>
export default meta
type Story = StoryObj<typeof meta>
export const SolarAndBattery: Story = { args: { solar } }
export const Collapsed: Story = { args: { open: false, solar } }
export const BatteryOnly: Story = { args: { value: { ...defaultUsage, winterMiddayKWh: 14.8 } } }
export const SolarOnly: Story = {
  args: { solar, value: { ...defaultUsage, winterSolarPercent: 60 } },
}
export const Neither: Story = {}
export const HigherOvernightUse: Story = {
  args: { solar, value: { ...defaultUsage, overnightKWh: 12 } },
}
export const UnknownGeneration: Story = {
  args: { solar: { solarKW: solar.solarKW, monthly: null } },
}
