import { defineConfig } from '@playwright/test'
import shared from '../../playwright.config.ts'

const chromium = shared
  .projects!.filter((project) => project.name !== 'storybook')
  .map((project) => ({ ...project, dependencies: [] }))

// Repeat the household decisions, bookmarks, and privacy checks at both sizes.
const webkit = chromium.map(({ name, use }) => ({
  name: 'webkit-' + name,
  testMatch: ['**/landing.spec.ts', '**/home-link.spec.ts', '**/privacy.spec.ts'],
  use: { ...use, browserName: 'webkit' as const, launchOptions: {} },
}))

export default defineConfig({
  ...shared,
  testDir: '.',
  outputDir: '../../.enket/site-results',
  projects: [...chromium, ...webkit],
})
