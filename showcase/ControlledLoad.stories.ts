import type { Meta, StoryObj } from '@storybook/svelte-vite'
import ControlledLoad from '../site/ui/ControlledLoad.svelte'

const meta = {
  title: 'Components/Segmented selectors',
  component: ControlledLoad,
  parameters: { layout: 'centered', wide: true },
  argTypes: { circuit: { control: false } },
} satisfies Meta<typeof ControlledLoad>
export default meta
type Story = StoryObj<typeof meta>
export const Defaults: Story = {}
export const SeparateCircuit: Story = { args: { circuit: 'yes' } }
