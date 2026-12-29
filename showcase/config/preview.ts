import type { Preview } from '@storybook/svelte-vite'
import '../../site/ui/eucalyptus.css'

export default {
  parameters: {
    layout: 'padded',
    options: { storySort: { order: ['Plan comparison', 'Components'] } },
  },
  beforeEach({ canvasElement }) {
    canvasElement.classList.add('enket')
  },
} satisfies Preview
