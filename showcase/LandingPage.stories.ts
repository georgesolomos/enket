import type { Meta, StoryObj } from '@storybook/svelte-vite'
import LandingPage from './LandingPage.svelte'

const meta = {
  title: 'Examples/Landing page',
  parameters: { layout: 'fullscreen' },
  component: LandingPage,
} satisfies Meta<typeof LandingPage>
export default meta
export const FirstVisit: StoryObj<typeof meta> = {}
