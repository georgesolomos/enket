import type { Meta, StoryObj } from '@storybook/svelte-vite'
import Timeline from '../site/ui/Timeline.svelte'

const meta = { title: 'Components/Timeline', component: Timeline } satisfies Meta<typeof Timeline>
export default meta
export const AcrossMidnight: StoryObj<typeof meta> = {
  args: {
    bands: [
      {
        track: 'buy',
        from: '21:00',
        until: '05:00',
        priceAUDPerKWh: '0.22',
      },
    ],
  },
}
