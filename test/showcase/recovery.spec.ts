import { expect, test, type Page } from '@playwright/test'
import { accessible, open, textSizes } from './fixture.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true })
const loadFailure = 'We couldn’t load the plans'
const picks = (page: Page) => page.getByRole('region', { name: 'Plan picks' })

async function retry(page: Page) {
  const action = button(page, 'Try again')
  if (test.info().project.use.hasTouch) await action.tap()
  else await action.press('Enter')
}

test('First download fails without a comparison and retry keeps the home', async ({ page }) => {
  const offline = await open(page, 'examples-landing-page--first-load-failure')
  const url = page.url()
  await expect(heading(page, loadFailure)).toBeFocused()
  await expect(page.getByRole('main')).toContainText('Postcode 5000')
  await expect(page.getByRole('main')).not.toContainText(/Catalogue|Export|Reward|\$/)
  await expect(picks(page)).toHaveCount(0)
  await accessible(page)
  await retry(page)
  await expect(heading(page, 'Compare plans')).toBeFocused()
  await expect(page.locator('.home')).toContainText('10 kW solar · 32 kWh usable battery')
  await expect(picks(page).locator('dd')).toHaveText([/Export.*312.88/, /Export/, /Reward/])
  await button(page, 'Change home').click()
  await expect(page.getByRole('textbox')).toBeFocused()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(2)
  for (const size of await page.getByRole('spinbutton').all()) await expect(size).toHaveValue('')
  expect(page.url()).toBe(url)
  offline()
})

test('Missing Ausgrid file hides Adelaide and retries the exact network', async ({ page }) => {
  const offline = await open(page, 'examples-landing-page--missing-supply-file')
  await expect(heading(page, loadFailure)).toBeFocused()
  const main = page.getByRole('main')
  await expect(main).toContainText('Postcode 2113')
  await expect(main).toContainText('Ausgrid')
  await expect(main).not.toContainText(/5000|Export|Reward|reviewed plans|doesn’t cover|\$/)
  await expect(page.getByRole('article')).toHaveCount(0)
  await retry(page)
  await expect(heading(page, 'Compare plans')).toBeFocused()
  await expect(page.getByRole('banner')).toContainText('2113 · Ausgrid')
  await expect(page.getByRole('article')).toContainText('TIMER')
  await button(page, 'Change home').click()
  await button(page, 'Compare plans').click()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  offline()
})

test('A clock behind generation holds both age and estimates', async ({ page }) => {
  const offline = await open(page, 'examples-landing-page--check-clock')
  await expect(heading(page, 'Check your device clock')).toBeFocused()
  await expect(page.getByRole('main')).not.toContainText(/hours old|\$|Export/)
  await button(page, 'Change home').click()
  await expect(page.getByRole('textbox')).toHaveValue('5000')
  offline()
})

async function narrow(page: Page) {
  await page.setViewportSize({ width: 320, height: 844 })
  for (const size of textSizes(!!test.info().project.use.hasTouch)) {
    const overflow = await page.evaluate(({ px, family }) => {
      document.documentElement.style.fontSize = px + 'px'
      document.querySelector<HTMLElement>('.enket')!.style.fontFamily = family
      return [...document.querySelectorAll('html,main,h1,p,aside,details,summary,button')]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName)
    }, size)
    expect(overflow).toEqual([])
  }
  await accessible(page)
}

test('Both ways out of the retry panel fit enlarged text', async ({ page }, info) => {
  const offline = await open(
    page,
    'examples-landing-page--first-load-failure',
    !!info.project.use.hasTouch,
  )
  await expect(button(page, 'Try again')).toBeInViewport({ ratio: 1 })
  await narrow(page)
  await button(page, 'Change home').click()
  await expect(page.getByRole('textbox')).toBeFocused()
  offline()
})
