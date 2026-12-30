import { defineConfig } from '@playwright/test'

const disableSandbox =
  process.env['RUNNER_ENVIRONMENT'] === 'github-hosted' &&
  process.env['ENKET_DISABLE_CHROMIUM_SANDBOX'] === 'true'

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
    launchOptions: { chromiumSandbox: !disableSandbox },
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    trace: 'off',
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
