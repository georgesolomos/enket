import type { Preview } from '@storybook/svelte-vite'
import '../../site/ui/eucalyptus.css'

export default {
  parameters: { layout: 'padded' },
  beforeEach({ canvasElement, parameters }) {
    canvasElement.classList.add('enket')
    if (parameters['layout'] === 'centered') {
      // Inline size containment needs an explicit width in Storybook's centred canvas.
      const width = parameters['wide'] ? '44rem' : '28rem'
      canvasElement.style.width = `min(${width}, 100vw)`
      canvasElement.style.background = 'transparent'
      return () => {
        canvasElement.style.removeProperty('width')
        canvasElement.style.removeProperty('background')
      }
    }
    return undefined
  },
} satisfies Preview
