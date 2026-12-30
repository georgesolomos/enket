import { test as base, expect, type Page } from '@playwright/test'
import { at } from '../fixtures/national.ts'
import { preview } from './server.ts'

type Site = Awaited<ReturnType<typeof preview>>
export const test = base.extend<{ site: Site }>({
  site: async ({ page }, use) => {
    const site = await preview()
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    try {
      await page.clock.setFixedTime(new Date(at))
      await page.goto(site.url)
      await use(site)
      expect(errors).toEqual([])
      expect(page.url()).toBe(site.url)
    } finally {
      site.close()
    }
  },
})
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export async function enter(page: Page, postcode: string, solar = true, battery = true) {
  await page.getByRole('textbox', { name: 'Postcode' }).fill(postcode)
  for (const [equipment, owned] of [
    ['solar', solar],
    ['battery', battery],
  ] as const) {
    const choice = page
      .getByRole('group', { name: new RegExp(equipment) })
      .getByRole('radio', { name: owned ? 'Yes' : 'No' })
    if (test.info().project.use.hasTouch) await choice.tap()
    else await choice.press('Space')
  }
  await button(page, 'Compare plans').press('Enter')
}
