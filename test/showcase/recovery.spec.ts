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
      return (
        [...document.querySelectorAll('html,main,h1,p,aside,details,summary,dt,dd,button')]
          // The phone layout keeps the comparison heading and live announcements for screen readers.
          .filter(
            (el) =>
              el.clientWidth &&
              getComputedStyle(el).clipPath === 'none' &&
              el.scrollWidth > el.clientWidth + 1,
          )
          .map((el) => el.tagName)
      )
    }, size)
    expect(overflow).toEqual([])
    for (const action of await page
      .locator('aside summary:visible, aside button:visible, .entry button:visible')
      .all()) {
      expect(
        await action.evaluate((el) => el.getBoundingClientRect().height),
      ).toBeGreaterThanOrEqual(44)
    }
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

const catalogue = (page: Page) => page.getByRole('complementary', { name: 'Plan catalogue' })
const age = 'Catalogue is 1 day and 4 hours old'
const failure = 'We couldn’t update the plans'

test('A failed refresh keeps the exact picks, sources, shortlist, and reference editable', async ({
  page,
}) => {
  const offline = await open(page, 'examples-landing-page--failed-refresh')
  const url = page.url()
  const notice = catalogue(page)
  await expect(notice).toContainText(failure)
  await expect(notice).toContainText(age)
  await expect(notice).toContainText('You can still compare offline')
  await expect(notice).toBeFocused()
  await expect(notice).toHaveAccessibleDescription(/1 day and 4 hours old.*compare offline/)
  await page.keyboard.press('Tab')
  await expect(notice.getByText('Catalogue details')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Try again')).toBeFocused()
  await expect(button(page, 'Try again')).toBeInViewport({ ratio: 1 })
  await expect(picks(page).locator('dd')).toHaveText([/Export.*312.88/, /Export/, /Reward/])
  await notice.getByText('Catalogue details').press('Enter')
  await expect(notice).toContainText('Edition 1 · Generated 28 Dec 2026, 00:00 UTC')
  await expect(notice).toContainText('Rates and availability can change')
  await expect(notice.locator('dt')).toHaveCount(9)
  await expect(notice.locator('dd')).toHaveText(Array(9).fill('1 day and 4 hours old'))
  await accessible(page)
  await notice.getByText('Catalogue details').click()
  await button(page, 'Shortlist Export').click()
  await button(page, 'Shortlist Reward').click()
  await button(page, 'Add my current plan').click()
  await page.getByRole('combobox', { name: 'Retailer' }).selectOption({ label: 'example' })
  await page.getByRole('button', { name: /Use Base/ }).click()
  await expect(page.getByRole('region', { name: 'Cost by season' })).toContainText(
    'Reward costs $101.15 less than Export over winter',
  )
  await retry(page)
  await expect(heading(page, 'Compare plans')).toBeFocused()
  await expect(notice).not.toContainText(failure)
  await expect(notice).toContainText(age)
  await expect(button(page, 'Try again')).toHaveCount(0)
  await expect(page.locator('.reference')).toContainText('Base')
  await expect(button(page, 'Shortlist · 2')).toBeVisible()
  await button(page, 'Shortlist · 2').click()
  await button(page, 'Compare shortlisted plans').click()
  await expect(page.getByRole('table', { name: 'Shortlisted plans' })).toContainText('Reward')
  expect(page.url()).toBe(url)
  offline()
})

test('Setting export to zero reverses the offline choice through two retries', async ({ page }) => {
  const offline = await open(page, 'examples-landing-page--offline-solar')
  const notice = catalogue(page)
  await expect(notice).toContainText(failure)
  await button(page, 'Add my current plan').click()
  await page.getByRole('combobox', { name: 'Retailer' }).selectOption({ label: 'example' })
  await page.getByRole('button', { name: /Use Base/ }).click()
  const plan = page.getByRole('article', { name: 'Export', exact: true })
  await expect(plan).toContainText('$586.09 less')
  await button(page, 'System settings').click()
  const limit = page.getByRole('spinbutton', { name: 'Grid export in kW' })
  await limit.fill('0')
  await expect(limit).toBeFocused()
  await expect(plan).toContainText('$40.15 more')
  await retry(page)
  await expect(notice).toContainText(failure)
  await expect(notice).toContainText(age)
  await expect(limit).toHaveValue('0')
  await expect(plan).toContainText('$40.15 more')
  await retry(page)
  await expect(notice).not.toContainText(failure)
  await expect(notice).toContainText(age)
  await expect(plan).toContainText('$40.15 more')
  offline()
})

test('Age remains visible without a deadline after a successful load', async ({ page }) => {
  const offline = await open(page, 'examples-landing-page--older-catalogue')
  const notice = catalogue(page)
  await expect(notice).toContainText('Catalogue is 7 days old')
  await expect(notice).not.toContainText(/due for review|Review due|Review needed/)
  await expect(notice).not.toContainText(failure)
  await expect(button(page, 'Try again')).toHaveCount(0)
  await notice.getByText('Catalogue details').click()
  await expect(notice.locator('dd').first()).toHaveText('7 days old')
  offline()
})

test('Catalogue evidence fits enlarged text alongside the usable comparison', async ({
  page,
}, info) => {
  const offline = await open(
    page,
    'examples-landing-page--failed-refresh',
    !!info.project.use.hasTouch,
  )
  await expect(button(page, 'Try again')).toBeVisible()
  await catalogue(page).getByText('Catalogue details').click()
  await narrow(page)
  offline()
})
