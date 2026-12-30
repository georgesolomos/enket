import type { Meta, StoryObj } from '@storybook/svelte-vite'
import ChargingInstructions from '../site/ui/ChargingInstructions.svelte'
import { winterExample } from './routines.ts'

const meta = {
  title: 'Components/Charging instructions',
  component: ChargingInstructions,
  parameters: { layout: 'centered', wide: true },
  argTypes: { steps: { control: false }, title: { control: false }, note: { control: false } },
} satisfies Meta<typeof ChargingInstructions>
export default meta
type Story = StoryObj<typeof meta>
export const PaidTopUp: Story = { args: winterExample('winter', 'balanced') }
export const MiddayOnly: Story = { args: winterExample('winter', 'set-and-forget') }
export const SolarFirst: Story = { args: winterExample('solar', 'balanced') }
