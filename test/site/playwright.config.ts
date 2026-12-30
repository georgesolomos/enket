import { defineConfig } from '@playwright/test'
import shared from '../../playwright.config.ts'

export default defineConfig({
  ...shared,
  testDir: '.',
  outputDir: '../../.enket/site-results',
  projects: shared
    .projects!.filter((p) => p.name !== 'storybook')
    .map((p) => ({ ...p, dependencies: [] })),
})
