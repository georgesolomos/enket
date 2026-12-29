import type { Meta, StoryObj } from '@storybook/svelte-vite'
import FilterToggle from '../site/ui/FilterToggle.svelte'

const meta = {
  title: 'Components/Filter toggle',
  component: FilterToggle,
  argTypes: { pressed: { control: false } },
  parameters: { layout: 'centered' },
  args: { label: 'Free window' },
} satisfies Meta<typeof FilterToggle>
export default meta
type Story = StoryObj<typeof meta>
export const Off: Story = {}
export const On: Story = { args: { pressed: true } }
