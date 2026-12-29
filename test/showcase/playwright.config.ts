import { defineConfig } from '@playwright/test'
import site from '../site/playwright.config.ts'

export default defineConfig({
  ...site,
  testDir: '.',
  outputDir: '../../.enket/showcase-results',
})
