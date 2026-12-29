import type { Meta, StoryObj } from '@storybook/svelte-vite'
import RetailerCheck from '../site/ui/RetailerCheck.svelte'
import { picks, disputedTimer } from './routines.ts'

const meta = {
  title: 'Components/Retailer check',
  component: RetailerCheck,
  parameters: { layout: 'centered', wide: true },
  argTypes: { message: { control: false } },
} satisfies Meta<typeof RetailerCheck>
export default meta
type Story = StoryObj<typeof meta>
const boost = picks('solar', 'maximise-earnings').check
if (!boost) throw Error('Missing export boost condition')
export const StoredSolar: Story = { args: { message: boost } }
export const DisputedPrice: Story = { args: { message: disputedTimer().check } }
