import { svelte } from '@sveltejs/vite-plugin-svelte'
import type { StorybookConfig } from '@storybook/svelte-vite'

export default {
  framework: { name: '@storybook/svelte-vite', options: { docgen: false } },
  features: { docgenServer: false },
  staticDirs: ['../generated/fonts'],
  stories: ['../*.stories.ts'],
  storySorts: [
    {
      order: [
        'Components',
        [
          'Equipment question',
          'Postcode',
          'Yes or no',
          'Capacity',
          'Action button',
          'Segmented selectors',
          'Filter toggle',
          'Plan filters',
          'Shortlist star',
          'Shortlist filter',
          'Plan search',
          'Plan sort',
          'Cost display',
          'Plan costs',
          'Plan status',
          'Price legend',
          'Time axis',
          'Timeline',
          'Routine choice',
          'Routine summary',
          'Charging instructions',
          'Retailer check',
          'Current plan',
          'Plan identity',
          'Household rates',
          'Rate field',
          'Annual saving',
          'Savings summary',
          'Plan details',
        ],
        'Examples',
      ],
    },
  ],
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  viteFinal(config) {
    config.plugins = [...(config.plugins ?? []), svelte({ configFile: false })]
    if (config.server) {
      // Vite roots Storybook at showcase/. Keep private archives and review files out.
      config.server.fs = {
        ...config.server.fs,
        allow: ['.', '../site', '../src', '../node_modules'],
      }
    }
    return config
  },
} satisfies StorybookConfig
