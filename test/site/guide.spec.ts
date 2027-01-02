import { expect } from '@playwright/test'
import { accessible } from '../showcase/fixture.ts'
import { button, enter, test } from './fixture.ts'

test('The guide explains the timer offline and preserves a partly entered home', async ({
  page,
  site,
}) => {
  const postcode = page.getByRole('textbox', { name: 'Postcode' })
  await postcode.fill('2113')
  const open = page.getByRole('link', { name: 'How Enket works' })
  const guide = page.getByRole('dialog', { name: 'How Enket works' })
  const before = site.requests.length
  await page.context().setOffline(true)
  await open.press('Enter')
  await expect(guide.getByRole('button').first()).toBeFocused()
  await expect(guide.getByRole('heading', { level: 2 })).toHaveText([
    'What does Enket do?',
    'What makes Enket different?',
    'How does Enket estimate my bill?',
    'What do the tabs mean?',
    'Do you store any of my data?',
  ])
  await expect(guide.locator('details[open]')).toHaveCount(0)
  await expect(guide.getByRole('listitem')).toHaveText([/^Matches/, /^Restricted/, /^Unpriced/])
  await guide.getByText('How a charging timer can change the winner').press('Enter')
  await expect(guide.getByText(/Invented plans/)).toBeVisible()
  // Independent of the tariff engine. This example has two daily loads and no solar.
  const flat = 365 + (182 * 16 + 183 * 30.8) * 0.2
  const fixed = 365 * 1.3
  const winterShortfall = 12 - (30 - 18.8) * 0.95 ** 2
  const timer = fixed + 183 * winterShortfall * 0.42
  const noCharge = fixed + 365 * 12 * 0.42
  const money = (n: number) =>
    '$' + n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const choices = guide.locator('dd')
  await expect(choices.first()).toHaveText(
    'Free hours costs about ' + money(timer) + ' a year. Flat costs ' + money(flat) + '.',
  )
  await expect(choices.last()).toHaveText(
    'Flat stays at ' + money(flat) + '. Free hours rises to ' + money(noCharge) + '.',
  )
  await guide.getByText('Why doesn’t Enket import NEM12 files?').press('Enter')
  await expect(guide.getByText(/2 kWh going to the grid/)).toBeVisible()
  await expect(guide.getByText(/applying new prices/)).toBeVisible()
  await guide.getByText('How to report an error').click()
  const email = 'enket@georgesolomos.com'
  await expect(guide.getByRole('link', { name: email })).toHaveAttribute('href', 'mailto:' + email)
  await accessible(page)
  await page.setViewportSize({ width: 320, height: 844 })
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  expect(await guide.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(open).toBeFocused()
  await expect(postcode).toHaveValue('2113')
  expect(site.requests).toHaveLength(before)
})

test('Return from the guide to the same offline shortlist and routine', async ({ page, site }) => {
  await enter(page, '5000')
  await button(page, 'Shortlist Reward').click()
  await button(page, 'Shortlist Export').click()
  await button(page, 'Shortlist · 2').click()
  const routine = page.getByRole('radio', { name: 'Set and forget' })
  await routine.press('Space')
  await expect(page.locator('.example')).toHaveAttribute('aria-busy', 'false')
  const before = site.requests.length
  const bookmark = page.url()
  const rows = page.getByRole('article')
  await expect(rows).toHaveCount(2)
  const original = await rows.allTextContents()
  await page.context().setOffline(true)
  const open = page.getByRole('link', { name: 'How Enket works' })
  const guide = page.getByRole('dialog', { name: 'How Enket works' })
  await open.click()
  await expect(page).toHaveURL(site.url + 'how-enket-works.html')
  await expect(page).toHaveTitle('How Enket works')
  await page.goBack()
  await expect(page).toHaveURL(bookmark)
  await expect(routine).toBeChecked()
  await page.goForward()
  await guide.getByText('Where the figures come from').click()
  await expect(guide.getByText(/Catalogue generated 28 Dec 2026/)).toBeVisible()
  await guide.getByRole('button', { name: 'Back to comparison' }).last().click()
  await expect(open).toBeFocused()
  await expect(routine).toBeChecked()
  expect(await rows.allTextContents()).toEqual(original)
  expect(page.url()).toBe(bookmark)
  expect(site.requests).toHaveLength(before)
})

test('The guide opens directly and reloads without requesting a catalogue', async ({
  page,
  site,
}) => {
  const link = page.getByRole('link', { name: 'How Enket works' })
  await expect(link).toHaveAttribute('href', 'how-enket-works.html')
  await page.goto(site.url + 'how-enket-works.html')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'How Enket works' })).toBeVisible()
  const guide = page.getByRole('main')
  await expect(guide).toContainText('Fictional example')
  await expect(guide.getByText('Yes, in your browser.')).toBeVisible()
  await expect(guide.getByText('Forget this home')).toBeVisible()
  await expect(guide.getByText(/that site receives your postcode and the plan ID/)).toBeVisible()
  await expect(guide.getByRole('link', { name: 'open source' })).toHaveAttribute(
    'href',
    'https://github.com/georgesolomos/enket',
  )
  await expect(guide.getByText(/no plans to earn revenue/)).toBeVisible()
  await accessible(page)
  expect(site.requests.some((request) => request.path.startsWith('/v1/'))).toBe(false)
  await page.getByRole('link', { name: 'Compare plans' }).first().click()
  await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('')
})

test('The private guide explains offer coverage with the sources', async ({ page, site }) => {
  const url = site.url + 'how-enket-works.html'
  await page.route(url, async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace('<html ', '<html data-catalogue="private" '),
    })
  })
  await page.goto(url)
  const main = page.getByRole('main')
  await expect(main).not.toContainText(/Real plans for local use|Fictional example/)
  const coverage = main.getByText(/Enket uses real electricity offers/)
  await expect(coverage).toBeHidden()
  await main.getByText('Where the figures come from').click()
  await expect(coverage).toBeVisible()
  await main.getByRole('link', { name: 'Compare plans' }).first().click()
})
