import { expect, test, type Page } from '@playwright/test'
import { accessible, open, textSizes } from './fixture.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const compare = (page: Page) => button(page, 'Compare shortlisted plans')
const grid = (page: Page) => page.getByRole('table', { name: 'Shortlisted plans' })

async function shortlist(page: Page, names: string[]) {
  for (const name of names) {
    if (name === 'Managed') await page.getByRole('tab', { name: /^Unpriced/ }).click()
    await button(page, 'Shortlist ' + name).click()
  }
  await expect(compare(page)).toHaveCount(0)
  await button(page, 'Shortlist · ' + names.length).click()
}

test('Search stays beside Compare when the shortlist opens on wide screens', async ({
  page,
}, info) => {
  test.skip(!!info.project.use.hasTouch)
  const offline = await open(page, 'plan-comparison--quick-filters')
  await shortlist(page, ['Export', 'Base', 'Reward'])
  const search = page.getByRole('searchbox', { name: 'Search shortlist' })
  for (const width of [1434, 1152, 768]) {
    await page.setViewportSize({ width, height: 844 })
    const action = await compare(page).boundingBox()
    const field = await search.boundingBox()
    if (!action || !field) throw new Error('Missing shortlist controls')
    expect(field.y).toBeCloseTo(action.y, 0)
    expect(field.x).toBeGreaterThan(action.x + action.width)
    expect(field.x + field.width).toBeLessThanOrEqual(width)
  }
  offline()
})

test('Two stars compare the same home, then return to the open plan', async ({ page }, info) => {
  const offline = await open(page, 'plan-comparison--quick-filters')
  await button(page, 'Reward').click()
  await button(page, 'Plan info').click()
  await shortlist(page, ['Export', 'Reward'])
  if (info.project.use.hasTouch) await compare(page).tap()
  else await compare(page).press('Enter')
  await expect(grid(page)).toContainText('$343.13 less')
  await expect(grid(page)).toContainText('$444.28 less over summer')
  await expect(grid(page)).toContainText('$101.15 less over winter')
  const values = (name: RegExp) => grid(page).getByRole('row', { name }).getByRole('cell')
  await expect(values(/^Supply charges/)).toHaveText(['$441.65', '$401.50'])
  await expect(values(/^Electricity bought/)).toHaveText(['$0.00', '$28.51'])
  await expect(values(/^Before credits/)).toHaveText(['$441.65', '$430.01'])
  await expect(values(/^Export credits/)).toHaveText(['−$754.53', '−$151.55'])
  await expect(values(/^Evening reward —/)).toHaveText(['—', '−$248.20'])
  await expect(values(/^Net for the year/)).toHaveText(['$312.88 credit', '$30.26 cost'])
  await expect(values(/^Sell 10/)).toHaveText(['10¢/kWh', /0¢\/kWh.*\n.*18:00–21:00/])
  await expect(values(/^Sell stored solar/)).toHaveText(['No', 'Both seasons'])
  await expect(grid(page)).not.toContainText('10.81 kWh')
  await button(page, 'Summer').press('Space')
  await expect(values(/^Stored solar sold/)).toHaveText(['0 kWh', '10.81 kWh'])
  await expect(grid(page)).toContainText('10.81 kWh')
  await expect(grid(page)).toContainText('18:00–21:00')
  await expect(grid(page)).toContainText('11:00–15:00')
  await expect(grid(page)).toContainText('12:00–15:00')
  await accessible(page)
  await button(page, 'System settings').click()
  await page.getByRole('spinbutton', { name: 'Grid export in kW' }).fill('0')
  await expect(grid(page)).toContainText('$259.84 less')
  await expect(values(/^Export credits/)).toHaveText(['$0.00', '$0.00'])
  await expect(values(/^Sell stored solar/)).toHaveText(['No', 'No'])
  await expect(values(/^Sell 10/)).toHaveText(['10¢/kWh', /0¢\/kWh.*\n.*18:00–21:00/])
  await expect(grid(page)).not.toContainText('10.81 kWh')
  await button(page, 'Back to shortlist').click()
  await expect(compare(page)).toBeFocused()
  await expect(button(page, 'Plan info')).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('.reference')).toContainText('Base')
  await expect(page.getByRole('article')).toHaveCount(2)
  offline()
})

test('Five stars can narrow to four, three, or two without changing the shortlist', async ({
  page,
}, info) => {
  const offline = await open(page, 'plan-comparison--quick-filters')
  await shortlist(page, ['Export', 'Base', 'Free', 'Reward', 'Managed'])
  await compare(page).click()
  const dialog = page.getByRole('dialog')
  const pick = (name: string) =>
    dialog.getByRole('checkbox', { name: new RegExp('^' + name + ' ') })
  const submit = button(page, 'Compare')
  await expect(dialog).toBeVisible()
  await pick('Base').check()
  await expect(submit).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(compare(page)).toBeFocused()
  await compare(page).click()
  await expect(pick('Base')).not.toBeChecked()
  for (const name of ['Base', 'Free', 'Reward', 'Managed']) await pick(name).check()
  await expect(pick('Export')).toBeDisabled()
  await accessible(page)
  await submit.click()
  const table = grid(page)
  await expect(table).not.toContainText('EXPORT1@EME')
  const year = table.getByRole('row', { name: /Yearly estimate/ })
  await expect(year.getByRole('cell').first()).toContainText('$30.26 cost Lowest estimate')
  await expect(table.getByRole('row', { name: /Summer October/ })).toContainText(
    'Equal lowest estimate',
  )
  await expect(table.getByText('Equal lowest estimate')).toHaveCount(2)
  await expect(table).toContainText('Monthly allowance unknown')
  await expect(
    table
      .getByRole('row', { name: /^Supply charges/ })
      .getByRole('cell')
      .last(),
  ).toHaveText('Unavailable')
  await expect(
    table
      .getByRole('row', { name: /^Virtual power plant/ })
      .getByRole('cell')
      .last(),
  ).toHaveText('Required')
  await expect(table).toContainText('Current plan')
  if (info.project.use.hasTouch) {
    const next = button(page, 'Next plan')
    await next.tap()
    await expect(page.getByText('Plans 2–3 of 4')).toBeVisible()
    await next.tap()
    await expect(next).toBeDisabled()
    const managed = table.getByRole('columnheader', { name: /Managed/ })
    await expect(managed).toBeInViewport({ ratio: 0.99 })
    await page.locator('.scroll').evaluate((el) => (el.scrollTop = el.scrollHeight))
    await expect(managed).toBeInViewport({ ratio: 0.99 })
    await button(page, 'Previous plan').press('Enter')
    await expect(next).toBeEnabled()
  } else {
    for (const width of [1434, 992]) {
      await page.setViewportSize({ width, height: 844 })
      await expect(button(page, 'Next plan')).toHaveCount(0)
      await expect(table.getByRole('columnheader', { name: /Managed/ })).toBeInViewport({
        ratio: 0.99,
      })
    }
  }
  await accessible(page)
  await button(page, 'Choose plans').click()
  await pick('Reward').uncheck()
  await submit.click()
  await expect(year.getByText('Equal lowest estimate')).toHaveCount(2)
  await button(page, 'Choose plans').click()
  await pick('Free').uncheck()
  await submit.click()
  await expect(page.getByRole('heading', { name: 'Head to head' })).toBeFocused()
  await expect(
    page.getByRole('status').filter({ hasText: 'Yearly comparison unavailable' }),
  ).toBeVisible()
  await expect(year).toContainText('$99.69')
  await expect(table).not.toContainText(/less over|Lowest estimate|Same cost/)
  await expect(table.getByRole('link')).toHaveCount(0)
  await expect(table).not.toContainText('Hours and rates')
  await button(page, 'Back to shortlist').click()
  await expect(compare(page)).toBeFocused()
  await expect(page.getByRole('article')).toHaveCount(5)
  await expect(button(page, 'Shortlist · 5')).toHaveAttribute('aria-pressed', 'true')
  offline()
})

test('Only matching stars count, and edits cannot silently replace either version', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--quick-filters')
  await shortlist(page, ['Export', 'Reward', 'Discount'])
  await button(page, 'Evening boost').click()
  await button(page, 'Shortlist Discount').click()
  await expect(compare(page)).toHaveCount(0)
  await button(page, 'Evening boost').click()
  const rates = page.getByRole('combobox', { name: 'Usage rates' })
  await rates.selectOption('single')
  await expect(compare(page)).toHaveCount(0)
  await rates.selectOption('timed')
  await compare(page).click()
  await expect(grid(page)).toContainText('$343.13 less')
  await expect(rates).toHaveCount(0)
  await button(page, 'Back to shortlist').click()
  await expect(rates).toHaveValue('timed')
  await compare(page).click()
  await button(page, 'Household settings').click()
  const radio = (name: string) => page.getByRole('radio', { name, exact: true })
  await radio('Yes').check()
  await expect(grid(page)).toHaveCount(0)
  await expect(page.getByText(/Outside filters · Export, Reward/)).toBeVisible()
  await radio('No').check()
  await expect(grid(page)).toContainText('$343.13 less')
  offline()
})

test('A chosen pair survives a different table order and a cancelled selection', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--quick-filters')
  await shortlist(page, ['Export', 'Base', 'Free'])
  await compare(page).click()
  await button(page, 'Choose plans').click()
  await page.getByRole('checkbox', { name: /^Export/ }).uncheck()
  await button(page, 'Compare').click()
  await expect(grid(page).getByText('Same cost')).toHaveCount(6)
  await button(page, 'Choose plans').click()
  await page.getByRole('checkbox', { name: /^Export/ }).check()
  await button(page, 'Cancel').click()
  await expect(button(page, 'Choose plans')).toBeFocused()
  await button(page, 'Back to shortlist').click()
  await page.getByRole('button', { name: /^Total cost/ }).click()
  await compare(page).click()
  await expect(grid(page).getByText('Same cost')).toHaveCount(6)
  await expect(grid(page)).not.toContainText('EXPORT1@EME')
  offline()
})

test('Narrow and enlarged views keep the picker and all columns reachable', async ({
  page,
}, info) => {
  const phone = !!info.project.use.hasTouch
  const offline = await open(page, 'plan-comparison--quick-filters', phone)
  await page.setViewportSize({ width: 320, height: 844 })
  await shortlist(page, ['Export', 'Discount', 'Reward', 'Managed'])
  await compare(page).click()
  for (const { px, family } of textSizes(phone)) {
    await page.evaluate(
      ({ px, family }) => {
        document.documentElement.style.fontSize = px + 'px'
        document.querySelector<HTMLElement>('.enket')!.style.fontFamily = family
      },
      { px, family },
    )
    await expect(button(page, 'Next plan')).toBeVisible()
    await button(page, 'Choose plans').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    const overflow = await page.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll('dialog[open],.bar,.nav,th,td,label,button'),
      ]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName + ' ' + el.textContent?.slice(0, 30)),
    )
    expect(overflow).toEqual([])
    await button(page, 'Cancel').click()
  }
  await accessible(page)
  offline()
})

test('The four-plan review separates the payment discount from supply and purchases', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--four-plans')
  const table = grid(page)
  const discounts = table.getByRole('row', { name: /^Payment discount/ }).getByRole('cell')
  await expect(discounts).toHaveText(['—', '—', '−$40.15', 'Unavailable'])
  await button(page, 'Household settings').click()
  await page.getByLabel('Use direct debit').uncheck()
  await expect(discounts).toHaveText(['—', '—', '−$20.08', 'Unavailable'])
  await expect(table.getByRole('row', { name: /^Before discounts/ }).getByRole('cell')).toHaveText([
    '$441.65',
    '$430.01',
    '$401.50',
    'Unavailable',
  ])
  offline()
})

test('The head-to-head review distinguishes scheduled sales from the advertised rate', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--head-to-head')
  const table = grid(page)
  await expect(table).toContainText('$343.13 less')
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(table.getByRole('row', { name: /^Sell stored solar/ }).getByRole('cell')).toHaveText(
    ['No', 'No'],
  )
  await expect(table.getByRole('row', { name: /^Sell 10/ })).toContainText('18:00–21:00')
  await expect(
    table
      .getByRole('row', { name: /^Export credits/ })
      .getByRole('cell')
      .last(),
  ).toHaveText('$0.00')
  offline()
})
