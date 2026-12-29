import type { Meta, StoryObj } from '@storybook/svelte-vite'
import PlanStatus from '../site/ui/PlanStatus.svelte'

const saved = { pin: false, starred: false, kept: false }
const meta = {
  title: 'Components/Plan status',
  component: PlanStatus,
  parameters: { layout: 'centered' },
  argTypes: {
    switching: { control: 'inline-radio', options: ['check-eligibility', 'inspect-only'] },
    status: { control: 'inline-radio', options: ['conditional', 'review-inactive'] },
    visible: { control: 'boolean' },
    saved: { control: 'object' },
  },
  args: { saved, visible: true, switching: 'check-eligibility', status: 'conditional' },
} satisfies Meta<typeof PlanStatus>
export default meta
type Story = StoryObj<typeof meta>
export const CheckEligibility: Story = {}
export const CurrentPlan: Story = {
  args: { saved: { ...saved, pin: true }, switching: 'inspect-only' },
}
export const Shortlisted: Story = { args: { saved: { ...saved, starred: true } } }
export const KeptVersion: Story = { args: { saved: { ...saved, kept: true } } }
export const CurrentOutsideFilters: Story = {
  args: { saved: { ...saved, pin: true }, visible: false, switching: 'inspect-only' },
}
export const KeptAndShortlisted: Story = {
  args: { saved: { ...saved, starred: true, kept: true }, visible: false },
}
export const ForReviewOnly: Story = { args: { switching: 'inspect-only' } }
export const ReviewExpired: Story = {
  args: {
    saved: { ...saved, pin: true, starred: true },
    status: 'review-inactive',
    switching: 'inspect-only',
  },
}
