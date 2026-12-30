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
export const TimedBill = {
  args: {
    initial: {
      ...bill,
      directAUDPerKWh: '0.05',
      periods: {
        buy: [
          { from: '00:00', until: '06:00', days: 'daily', price: '0.15' },
          {
            from: '11:00',
            until: '14:00',
            days: 'daily',
            price: '0',
            allowance: { firstKWh: 24, excess: '0.30' },
          },
          { from: '16:00', until: '21:00', days: 'weekdays', price: '0.55' },
        ],
        sell: [{ from: '18:00', until: '21:00', days: 'daily', price: '0.25' }],
      },
    },
  },
  play: edit,
} satisfies Story
export const Overnight: Story = {
  args: {
    initial: {
      ...bill,
      periods: {
        buy: [{ from: '22:00', until: '06:00', days: 'weekdays', price: '0.15' }],
        sell: [],
      },
    },
  },
  play: edit,
}

export const FreeAllowance: Story = {
  args: TimedBill.args,
  play: async (context) => {
    await edit(context)
    const rows = context.canvasElement.querySelectorAll<HTMLButtonElement>(
      'form button[aria-expanded]',
    )
    rows[1]!.click()
    await tick()
  },
}
