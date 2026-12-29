import type { Meta, StoryObj } from '@storybook/svelte-vite'
import Comparison from './Comparison.svelte'

const meta = {
  id: 'plan-comparison',
  title: 'Examples/Plan comparison',
  parameters: { layout: 'fullscreen' },
  component: Comparison,
  argTypes: { scenario: { control: false } },
} satisfies Meta<typeof Comparison>
export default meta
type Story = StoryObj<typeof meta>
export const SolarAndBattery: Story = { args: { scenario: 'solar' } }
export const Winter: Story = { args: { scenario: 'winter' } }
export const DisputedTimer: Story = { args: { scenario: 'disputed' } }
