import { within } from 'storybook/test'
import type { Meta, StoryObj } from '@storybook/svelte-vite'
import LandingPage from './LandingPage.svelte'

const meta = {
  title: 'Examples/Landing page',
  parameters: { layout: 'fullscreen' },
  component: LandingPage,
} satisfies Meta<typeof LandingPage>
export default meta
export const FirstVisit: StoryObj<typeof meta> = {}

type Story = StoryObj<typeof meta>
function visit(
  postcode: string,
  { network, battery = true }: { network?: string; battery?: boolean } = {},
): NonNullable<Story['play']> {
  return async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Postcode' }), postcode)
    const solar = within(canvas.getByRole('group', { name: 'Do you have solar?' }))
    const storage = within(canvas.getByRole('group', { name: 'Do you have a battery?' }))
    await userEvent.click(solar.getByRole('radio', { name: 'Yes' }))
    await userEvent.click(storage.getByRole('radio', { name: battery ? 'Yes' : 'No' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Compare plans' }))
    await canvas.findByRole('button', { name: 'Change home' })
    if (network) {
      await userEvent.click(canvas.getByRole('radio', { name: network }))
      await userEvent.click(canvas.getByRole('button', { name: 'Compare plans' }))
      await canvas.findByRole('heading', { name: 'No reviewed plans for this network' })
    }
  }
}
export const ChooseNetwork: Story = { play: visit('2113') }
export const ConfirmTown: Story = { play: visit('6725') }
export const UnsupportedPostcode: Story = { play: visit('0872') }
export const NoReviewedPlans: Story = {
  play: visit('2648', { network: 'Essential Energy Standard' }),
}

export const FirstLoadFailure: Story = { args: { failures: [1] }, play: visit('5000') }
export const CheckClock: Story = {
  args: { decisionTime: '2026-12-27T23:59:59Z' },
  play: visit('5000'),
}
export const MissingSupplyFile: Story = {
  args: { failures: [3] },
  async play(context) {
    await visit('5000')(context)
    const { canvas, userEvent } = context
    await userEvent.click(canvas.getByRole('button', { name: 'Change home' }))
    const code = canvas.getByRole('textbox', { name: 'Postcode' })
    await userEvent.clear(code)
    await userEvent.type(code, '2113')
    await userEvent.click(canvas.getByRole('button', { name: 'Compare plans' }))
    await userEvent.click(await canvas.findByRole('radio', { name: 'Ausgrid' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Compare plans' }))
    await canvas.findByRole('button', { name: 'Try again' })
  },
}

function refresh(battery: boolean): NonNullable<Story['play']> {
  return async (context) => {
    await visit('5000', { battery })(context)
    const { canvas, userEvent } = context
    await userEvent.click(canvas.getByRole('button', { name: 'Change home' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Compare plans' }))
    await canvas.findByRole('button', { name: 'Try again' })
  }
}
export const FailedRefresh: Story = { args: { failures: [2] }, play: refresh(true) }
export const OfflineSolar: Story = { args: { failures: [2, 3] }, play: refresh(false) }
export const OlderCatalogue: Story = {
  args: { decisionTime: '2027-01-04T00:00:00Z' },
  play: visit('5000'),
}
