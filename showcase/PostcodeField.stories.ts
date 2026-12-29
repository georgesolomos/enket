import type { Meta, StoryObj } from '@storybook/svelte-vite'
import PostcodeField from '../site/ui/PostcodeField.svelte'

const meta = {
  title: 'Components/Postcode',
  component: PostcodeField,
  argTypes: { value: { control: false } },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof PostcodeField>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = { args: { value: '' } }
export const LeadingZero: Story = { args: { value: '0800' } }
export const Incomplete: Story = {
  args: { value: '800' },
  play: ({ canvasElement }) => {
    canvasElement.querySelector('input')!.checkValidity()
  },
}
