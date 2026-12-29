import type { Meta, StoryObj } from '@storybook/svelte-vite'
import RoutineChoice from '../site/ui/RoutineChoice.svelte'

const meta = { title: 'Components/Routine choice', component: RoutineChoice } satisfies Meta<
  typeof RoutineChoice
>
export default meta
export const Balanced: StoryObj<typeof meta> = { args: { value: 'balanced' } }
