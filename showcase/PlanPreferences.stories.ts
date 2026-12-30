import type { Meta, StoryObj } from '@storybook/svelte-vite'
import { defaultPlan } from '../site/ui/preferences.ts'
import PlanPreferences from '../site/ui/PlanPreferences.svelte'

const meta = {
  title: 'Components/Plan preferences',
  component: PlanPreferences,
  argTypes: { value: { control: false } },
  args: { battery: true, discounts: true, open: true },
} satisfies Meta<typeof PlanPreferences>
export default meta
type Story = StoryObj<typeof meta>
export const Both: Story = {}
export const Collapsed: Story = { args: { open: false } }
export const KeepControl: Story = {
  args: { discounts: false, value: { ...defaultPlan, control: 'decline' } },
}
export const PaymentsOnly: Story = { args: { battery: false } }
export const DirectDebitAlone: Story = {
  args: { value: { control: 'ask', payment: { payOnTime: false, directDebit: true } } },
}
