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
function askAboutSupply(postcode: string): NonNullable<Story['play']> {
  return async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Postcode' }), postcode)
    for (const answer of canvas.getAllByRole('radio', { name: 'Yes' }))
      await userEvent.click(answer)
    await userEvent.click(canvas.getByRole('button', { name: 'Compare plans' }))
    await canvas.findByRole('button', { name: 'Change home' })
  }
}
export const ChooseNetwork: Story = { play: askAboutSupply('2113') }
export const ConfirmTown: Story = { play: askAboutSupply('6725') }
