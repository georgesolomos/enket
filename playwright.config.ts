import { defineConfig } from '@playwright/test'
import { chromiumOptions } from './test/helpers/chromium.ts'

export default defineConfig({
  testDir: './test/showcase',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: true,
  workers: 4,
  retries: 0,
  reporter: 'list',
  outputDir: '.enket/showcase-results',
  use: {
    browserName: 'chromium',
    launchOptions: chromiumOptions(),
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'off',
    video: 'off',
    timezoneId: 'Australia/Adelaide',
  },
  projects: [
    { name: 'storybook', testMatch: 'storybook.setup.ts' },
    {
      name: 'desktop',
      dependencies: ['storybook'],
      use: { viewport: { width: 1434, height: 844 } },
    },
    {
      name: 'phone',
      dependencies: ['storybook'],
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
})
