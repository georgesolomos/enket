import type { Meta, StoryObj } from '@storybook/svelte-vite'
import ShortlistFilter from '../site/ui/ShortlistFilter.svelte'

const meta = {
  title: 'Components/Shortlist filter',
  component: ShortlistFilter,
  argTypes: {
    pressed: { control: false },
    count: { control: { type: 'number', min: 0, step: 1 } },
  },
  parameters: { layout: 'centered' },
  args: { count: 0 },
} satisfies Meta<typeof ShortlistFilter>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = {}
export const WithStars: Story = { args: { count: 2 } }
export const ShortlistOnly: Story = { args: { pressed: true, count: 2 } }
