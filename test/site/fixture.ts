import { test as base, expect, type Page } from '@playwright/test'
import { at } from '../fixtures/national.ts'
import { preview } from './server.ts'

type Site = Awaited<ReturnType<typeof preview>>
export const test = base.extend<{ site: Site }>({
  site: async ({ page }, use) => {
    await withPreview(page, use)
  },
})
export async function withPreview(page: Page, use: (site: Site) => Promise<void>) {
  const site = await preview()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    // Allow only this test's static origin, including worker fetches, from first navigation.
    await page.context().route('**/*', (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (
        !request.url().startsWith(site.url) ||
        url.search ||
        url.hash ||
        request.method() !== 'GET' ||
        request.postData() !== null
      ) {
        errors.push('Unexpected ' + request.resourceType() + ' request')
        return route.abort()
      }
      return route.continue()
    })
    await page.clock.setFixedTime(new Date(at))
    await page.goto(site.url)
    await use(site)
    expect(errors).toEqual([])
    const current = new URL(page.url())
    expect(current.hash).toMatch(
      /^(?:#postcode=\d{4}&solar=\d+(?:\.\d{1,2})?&battery=\d+(?:\.\d{1,2})?)?$/,
    )
    current.hash = ''
    expect(current.href).toBe(site.url)
  } finally {
    site.close()
  }
}

export async function pauseNextComparison(page: Page) {
  await page.evaluate(() => {
    const send = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (message) {
      Worker.prototype.postMessage = send
      window.addEventListener('resume-comparison', () => this.postMessage(message), { once: true })
    }
  })
  return () => page.evaluate(() => window.dispatchEvent(new Event('resume-comparison')))
}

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
