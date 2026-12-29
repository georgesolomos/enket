import type { Meta, StoryObj } from '@storybook/svelte-vite'
import ShortlistStar from '../site/ui/ShortlistStar.svelte'

const meta = {
  title: 'Components/Shortlist star',
  component: ShortlistStar,
  argTypes: { starred: { control: false } },
  parameters: { layout: 'centered' },
  args: { plan: 'Sun Saver' },
} satisfies Meta<typeof ShortlistStar>
export default meta
type Story = StoryObj<typeof meta>
export const Unstarred: Story = {}
export const Starred: Story = { args: { starred: true } }
