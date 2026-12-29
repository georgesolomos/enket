import type { Meta, StoryObj } from '@storybook/svelte-vite'
import { tick } from 'svelte'
import CurrentPlanExample from './CurrentPlanExample.svelte'
import { lookup } from './generated/cases.ts'

const meta = {
  title: 'Components/Current plan',
  component: CurrentPlanExample,
  parameters: { layout: 'centered' },
  argTypes: { initial: { control: false }, empty: { control: false } },
} satisfies Meta<typeof CurrentPlanExample>
export default meta
type Story = StoryObj<typeof meta>

// Reach each dialog state through the same controls as the household.
function search(method?: 'name' | 'id', text = ''): NonNullable<Story['play']> {
  return async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')!.click()
    await tick()
    if (!method) return
    const select = canvasElement.querySelector('select')!
    select.value = 'Wattle'
    select.dispatchEvent(new Event('change', { bubbles: true }))
    await tick()
    if (method === 'id') {
      canvasElement.querySelector<HTMLButtonElement>('dialog .method button')!.click()
      await tick()
    }
    const field = canvasElement.querySelector('input')!
    field.value = text
    field.dispatchEvent(new Event('input', { bubbles: true }))
    await tick()
  }
}

export const Add: Story = {}
export const ChooseRetailer: Story = { play: search() }
export const ByName: Story = { play: search('name', 'Saver') }
export const SamePlanId: Story = { play: search('id', '00124@EME') }
export const NoMatch: Story = { play: search('id', '00124') }
export const OutsideFilters: Story = { args: { initial: lookup.old } }
export const Change: Story = { args: { initial: lookup.recent }, play: search() }
export const Unavailable: Story = { args: { initial: 'f'.repeat(64) } }
export const NoLocalPlans: Story = { args: { empty: true }, play: search() }
