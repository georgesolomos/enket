import type { Meta, StoryObj } from '@storybook/svelte-vite'
import TimeAxis from '../site/ui/TimeAxis.svelte'

const meta = {
  title: 'Components/Time axis',
  component: TimeAxis,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof TimeAxis>
export default meta
type Story = StoryObj<typeof meta>
export const FullDay: Story = { parameters: { wide: true } }
export const Compact: Story = {}
