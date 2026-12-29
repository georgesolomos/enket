import type { Meta, StoryObj } from '@storybook/svelte-vite'
import YesNo from '../site/ui/YesNo.svelte'

const meta = {
  title: 'Components/Yes or no',
  component: YesNo,
  argTypes: { name: { control: false }, value: { control: false } },
  parameters: { layout: 'centered' },
  args: { name: 'solar', question: 'Do you have solar?' },
} satisfies Meta<typeof YesNo>
export default meta
type Story = StoryObj<typeof meta>
export const Unanswered: Story = {}
export const Yes: Story = { args: { value: true } }
export const No: Story = { args: { value: false } }
export const Required: Story = {
  play: ({ canvasElement }) => {
    canvasElement.querySelector('input')!.checkValidity()
  },
}
