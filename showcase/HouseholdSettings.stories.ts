import type { Meta, StoryObj } from '@storybook/svelte-vite'
import HouseholdSettings from '../site/ui/HouseholdSettings.svelte'
import { defaultUsage } from '../site/ui/usage.ts'
import { examples } from './generated/cases.ts'

const solar = examples.solar.balanced.profile
const meta = {
  title: 'Components/Household settings',
  component: HouseholdSettings,
  args: { open: true, discounts: false },
  argTypes: { payment: { control: false }, solar: { control: false }, value: { control: false } },
} satisfies Meta<typeof HouseholdSettings>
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

export const PaymentDiscounts: Story = { args: { solar, discounts: true } }
export const PaymentsWithoutSolar: Story = { args: { discounts: true } }
export const DirectDebitAlone: Story = {
  args: { solar, discounts: true, payment: { payOnTime: false, directDebit: true } },
}
