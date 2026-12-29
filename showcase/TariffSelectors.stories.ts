import type { Meta, StoryObj } from '@storybook/svelte-vite'
import TariffSelectors from '../site/ui/TariffSelectors.svelte'

const meta = {
  title: 'Components/Segmented selectors',
  component: TariffSelectors,
  parameters: { layout: 'centered', wide: true },
  argTypes: { usage: { control: false }, circuit: { control: false } },
} satisfies Meta<typeof TariffSelectors>
export default meta
type Story = StoryObj<typeof meta>
export const Defaults: Story = {}
export const TimeOfUse: Story = { args: { usage: 'timed', circuit: 'no' } }
export const ControlledLoad: Story = { args: { usage: 'single', circuit: 'yes' } }
