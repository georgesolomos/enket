import type { Meta, StoryObj } from '@storybook/svelte-vite'
import CapacityField from '../site/ui/CapacityField.svelte'

const meta = {
  title: 'Components/Capacity',
  component: CapacityField,
  argTypes: {
    equipment: { control: 'inline-radio', options: ['solar', 'battery'] },
    value: { control: false },
  },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof CapacityField>
export default meta
type Story = StoryObj<typeof meta>
export const Solar: Story = { args: { equipment: 'solar' } }
export const Battery: Story = { args: { equipment: 'battery', value: 13.5 } }
export const Invalid: Story = { args: { equipment: 'solar', value: 0 } }
