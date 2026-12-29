import type { Meta, StoryObj } from '@storybook/svelte-vite'
import ActionButton from '../site/ui/ActionButton.svelte'

const meta = {
  title: 'Components/Action button',
  component: ActionButton,
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary'] },
    type: { control: 'select', options: ['button', 'submit', 'reset'] },
  },
  args: { variant: 'primary', type: 'button', arrow: false, disabled: false },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof ActionButton>
export default meta
type Story = StoryObj<typeof meta>
export const Primary: Story = { args: { label: 'Compare plans', arrow: true, type: 'submit' } }
export const Secondary: Story = {
  args: { label: 'Try the Adelaide example', arrow: true, variant: 'secondary' },
}
export const Disabled: Story = { args: { label: 'Comparing plans…', disabled: true } }
