import type { Meta, StoryObj } from '@storybook/svelte-vite'
import RetailerCheck from '../site/ui/RetailerCheck.svelte'
import { planAdvice } from './routines.ts'
import { examples } from './generated/cases.ts'

const meta = {
  title: 'Components/Retailer check',
  component: RetailerCheck,
  parameters: { layout: 'centered', wide: true },
  argTypes: { message: { control: false } },
} satisfies Meta<typeof RetailerCheck>
export default meta
type Story = StoryObj<typeof meta>
const model = examples.solar['maximise-earnings']
const boost = planAdvice(model.versions[model.comparison.summerPick!]!, model.assumptions)?.check
if (!boost) throw Error('Missing export boost condition')
export const StoredSolar: Story = { args: { message: boost } }
export const DisputedPrice: Story = {
  args: { message: 'Ask the retailer for the price per kWh and the daily limit.' },
}
