import type { Meta, StoryObj } from '@storybook/svelte-vite'
import PlanFilters from '../site/ui/PlanFilters.svelte'

const meta = {
  title: 'Components/Plan filters',
  component: PlanFilters,
  parameters: { layout: 'centered', wide: true },
  argTypes: {
    noVppOnly: { control: false },
    freeHoursOnly: { control: false },
    eveningBoostOnly: { control: false },
    shortlistOnly: { control: false },
    count: { control: { type: 'number', min: 0, step: 1 } },
  },
  args: {
    solar: true,
    battery: true,
    count: 0,
    brands: new Map([['example', 8]]),
    hiddenRetailers: [] as string[],
  },
} satisfies Meta<typeof PlanFilters>
export default meta
type Story = StoryObj<typeof meta>
export const SolarAndBattery: Story = {}
export const BatteryOnly: Story = { args: { solar: false } }
export const SolarOnly: Story = { args: { battery: false } }
export const Neither: Story = { args: { solar: false, battery: false } }
export const Combined: Story = { args: { count: 3, freeHoursOnly: true, shortlistOnly: true } }
export const EmptyShortlist: Story = { args: { shortlistOnly: true } }
export const NoRequiredVpp: Story = { args: { noVppOnly: true } }
