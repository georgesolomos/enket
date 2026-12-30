import { test } from '@playwright/test'
import { householdJourneys } from '../helpers/households.ts'
import { withPreview } from './fixture.ts'

// The shared journeys use Playwright's page fixture in both clients.
test.use({
  page: async ({ page }, use) => withPreview(page, () => use(page)),
})
householdJourneys()
