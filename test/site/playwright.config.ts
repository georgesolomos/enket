import { defineConfig } from '@playwright/test'
import shared from '../../playwright.config.ts'

const chromium = shared
  .projects!.filter((project) => project.name !== 'storybook')
  .map((project) => ({ ...project, dependencies: [] }))

// Repeat the household decisions, bookmarks, and privacy checks at both sizes.
function householdProjects(browserName: 'webkit' | 'firefox') {
  return chromium.map(({ name, use }) => ({
    name: browserName + '-' + name,
    testMatch: [
      '**/guide.spec.ts',
      '**/landing.spec.ts',
      '**/home-link.spec.ts',
      '**/privacy.spec.ts',
    ],
    use: { ...use, browserName, launchOptions: {} },
  }))
}

export default defineConfig({
  ...shared,
  testDir: '.',
  outputDir: '../../.enket/site-results',
  projects: [...chromium, ...householdProjects('webkit'), ...householdProjects('firefox')],
})
