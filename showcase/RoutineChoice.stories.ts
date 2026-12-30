import type { Meta, StoryObj } from '@storybook/svelte-vite'
import RoutineChoice from '../site/ui/RoutineChoice.svelte'

const meta = {
  title: 'Components/Routine choice',
  component: RoutineChoice,
  parameters: { layout: 'centered', wide: true },
  argTypes: { value: { control: false } },
} satisfies Meta<typeof RoutineChoice>
export default meta
type Story = StoryObj<typeof meta>
export const Balanced: Story = { args: { value: 'balanced' } }
export const SetAndForget: Story = { args: { value: 'set-and-forget' } }
export const MaximiseEarnings: Story = { args: { value: 'maximise-earnings' } }
export const Custom: Story = { args: { value: 'custom' } }
