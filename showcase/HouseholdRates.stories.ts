import type { Meta, StoryObj } from '@storybook/svelte-vite'
import { tick } from 'svelte'
import CurrentPlanExample from './CurrentPlanExample.svelte'
import { simpleVersions, lookup } from './generated/cases.ts'

const meta = {
  title: 'Components/Household rates',
  component: CurrentPlanExample,
  parameters: { layout: 'centered' },
  argTypes: { initial: { control: false }, simple: { control: false } },
  args: { simple: true },
} satisfies Meta<typeof CurrentPlanExample>
export default meta
type Story = StoryObj<typeof meta>

const flat = Object.values(simpleVersions).find((row) => row.label === 'Flat')!
const bill = {
  name: 'My bill',
  postcode: '5000',
  distributor: 'Local',
  supplyAUD: '1.25',
  usageAUDPerKWh: '0.30',
}

const edit: NonNullable<Story['play']> = async ({ canvasElement }) => {
  canvasElement.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')!.click()
  await tick()
  canvasElement.querySelector<HTMLButtonElement>('button.manual')?.click()
  await tick()
}
export const FromBill: Story = { play: edit }
export const WithoutSolar: Story = { args: { simple: false }, play: edit }
export const CompatiblePlan: Story = { args: { initial: flat.facts.key }, play: edit }
export const FreeHours: Story = { args: { simple: false, initial: lookup.recent }, play: edit }
export const Invalid: Story = {
  play: async (context) => {
    await edit(context)
    context.canvasElement.querySelector('form')!.requestSubmit()
  },
}
export const Edit: Story = {
  args: { initial: { ...bill, peakAUDPerKWh: '0.45', directAUDPerKWh: '0.07' } },
  play: edit,
}
export const UnknownCredit: Story = { args: { initial: bill } }
export const ZeroCredit: Story = { args: { initial: { ...bill, directAUDPerKWh: '0' } } }
export const OtherSupply: Story = { args: { initial: { ...bill, distributor: 'Other' } } }
