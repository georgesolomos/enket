import type { Meta, StoryObj } from '@storybook/svelte-vite'
import RoutineSummary from '../site/ui/RoutineSummary.svelte'
import { picks, disputedTimer } from './routines.ts'

const meta = {
  title: 'Components/Routine summary',
  component: RoutineSummary,
  argTypes: {
    facts: { control: false },
    charging: { control: false },
    check: { control: false },
    title: { control: false },
  },
} satisfies Meta<typeof RoutineSummary>
export default meta
type Story = StoryObj<typeof meta>
export const SolarAndBattery: Story = { args: picks('solar', 'balanced') }
export const DifferentWinterPick: Story = { args: picks('solar', 'maximise-earnings') }
export const NoScheduledSale: Story = { args: picks('solar', 'set-and-forget') }
export const WinterTimers: Story = { args: picks('winter', 'balanced') }
export const MiddayOnly: Story = { args: picks('winter', 'set-and-forget') }
export const Shortlist: Story = { args: picks('winter', 'balanced', true) }
export const DisputedTimer: Story = { args: disputedTimer() }
