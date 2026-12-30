import type { Meta, StoryObj } from '@storybook/svelte-vite'
import AnnualSaving from '../site/ui/AnnualSaving.svelte'
import { topUp, credits, current, close, tie, tiny, missing } from './savings-examples.ts'

const meta = {
  title: 'Components/Annual saving',
  component: AnnualSaving,
  parameters: { layout: 'centered' },
  argTypes: { saving: { control: false }, inTable: { control: false } },
} satisfies Meta<typeof AnnualSaving>
export default meta
type Story = StoryObj<typeof meta>
export const Save: Story = { args: { saving: topUp.saving } }
export const PayMore: Story = { args: { saving: credits.saving } }
export const CurrentPlan: Story = { args: { saving: current } }
export const Close: Story = { args: { saving: close.saving } }
export const ExactTie: Story = { args: { saving: tie.saving } }
export const UnderOneCent: Story = { args: { saving: tiny.saving } }
export const MissingCredit: Story = { args: { saving: missing.saving } }
