import type { Meta, StoryObj } from '@storybook/svelte-vite'
import Timeline from '../site/ui/Timeline.svelte'

const meta = { title: 'Components/Timeline', component: Timeline } satisfies Meta<typeof Timeline>
export default meta
export const AcrossMidnight: StoryObj<typeof meta> = {
  args: {
    bands: [
      {
        track: 'buy',
        action: 'overnight',
        basis: 'routine',
        from: '21:00',
        until: '05:00',
        priceAUDPerKWh: '0.22',
        kWh: '4',
      },
      {
        track: 'charge',
        action: 'paid-refill',
        basis: 'routine',
        from: '04:00',
        until: '05:00',
        priceAUDPerKWh: '0.22',
        kWh: '1',
      },
    ],
  },
}
