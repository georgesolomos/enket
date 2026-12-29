import type { Meta, StoryObj } from '@storybook/svelte-vite'
import PlanIdentity from '../site/ui/PlanIdentity.svelte'
import { lookup } from './generated/cases.ts'

const meta = {
  title: 'Components/Plan identity',
  component: PlanIdentity,
  parameters: { layout: 'centered' },
  argTypes: { row: { control: false }, date: { control: 'text' } },
  args: { date: '1 Dec 2026', row: lookup.versions[lookup.recent]! },
} satisfies Meta<typeof PlanIdentity>
export default meta
type Story = StoryObj<typeof meta>
export const Current: Story = {}
export const Closed: Story = { args: { row: lookup.versions[lookup.old]!, date: '1 July 2026' } }
export const MissingCharge: Story = { args: { row: lookup.versions[lookup.other]! } }
