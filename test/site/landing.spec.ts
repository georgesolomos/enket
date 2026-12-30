import { test } from '@playwright/test'
import { householdJourneys } from '../helpers/households.ts'
import { at } from '../fixtures/national.ts'
import { preview } from './server.ts'
test.use({
  page: async ({ page }, use) => {
    const site = await preview()
    try {
      await page.clock.setFixedTime(new Date(at))
      await page.goto(site.url)
      await use(page)
    } finally {
      site.close()
    }
  },
})
householdJourneys(async (page) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  return () => {
    if (errors.length) throw Error(errors.join(' '))
  }
})
