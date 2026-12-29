import type { Meta, StoryObj } from '@storybook/svelte-vite'
import EquipmentQuestion from '../site/ui/EquipmentQuestion.svelte'

const meta = {
  title: 'Components/Equipment question',
  component: EquipmentQuestion,
  argTypes: {
    equipment: { control: 'inline-radio', options: ['solar', 'battery'] },
    size: { control: false },
    owned: { control: false },
  },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof EquipmentQuestion>
export default meta
type Story = StoryObj<typeof meta>
export const Solar: Story = { args: { equipment: 'solar' } }
export const Battery: Story = { args: { equipment: 'battery' } }
export const SolarWithSize: Story = { args: { equipment: 'solar', owned: true, size: 6.6 } }
export const BatteryWithExample: Story = { args: { equipment: 'battery', owned: true } }
export const NoBattery: Story = { args: { equipment: 'battery', owned: false } }
