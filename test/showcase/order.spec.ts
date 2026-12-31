import { includeAllRates } from '../helpers/filters.ts'
import { expect, test, type Page } from '@playwright/test'
import { open, accessible } from './fixture.ts'

const story = 'plan-comparison--quick-filters'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const order = (page: Page) => page.getByRole('group', { name: 'Sort plans' })
const picks = (page: Page) => page.getByRole('region', { name: 'Plan picks' })
const names = (page: Page) => page.getByRole('article').getByRole('heading', { level: 3 })

test('All four headings sort the same home without changing picks, stars or open versions', async ({
  page,
}, info) => {
  const offline = await open(page, story)
  await includeAllRates(page)
  const annual = 'Export Reward Discount Base Free Circuit Closed Disputed Managed'
  await expect(names(page)).toHaveText(annual.split(' '))
  await expect(picks(page).locator('.saving')).toHaveText([
    'Save $412.57 over the year vs Base',
    'Save $413.69 over Oct–Mar vs Base',
    'Save $100.02 over Apr–Sep vs Base',
  ])
  const original = await picks(page).innerText()
  const reward = page.getByRole('article', { name: 'Reward' })
  await button(page, 'Shortlist Reward').click()
  await button(page, 'Open Reward details · Winter').click()
  await button(page, 'Plan info').click()
  await expect(reward).toContainText('REWARD1@EME')
  for (const [column, direction, rows] of [
    [
      'Total cost',
      'descending',
      'Base Free Discount Reward Export Circuit Closed Disputed Managed',
    ],
    ['Plan name', 'ascending', 'Base Circuit Closed Discount Disputed Export Free Managed Reward'],
    ['Plan name', 'descending', 'Reward Managed Free Export Disputed Discount Closed Circuit Base'],
    ['Summer', 'ascending', 'Export Discount Base Circuit Free Reward Closed Disputed Managed'],
    ['Summer', 'descending', 'Reward Base Circuit Free Discount Export Closed Disputed Managed'],
    ['Total cost', 'ascending', annual],
    ['Winter', 'ascending', 'Reward Discount Base Free Export Circuit Closed Disputed Managed'],
    ['Winter', 'descending', 'Export Base Free Discount Reward Circuit Closed Disputed Managed'],
  ] as const) {
    const head = order(page).getByRole('button', { name: new RegExp('^' + column) })
    if (info.project.use.hasTouch) await head.tap()
    else {
      await head.press('Enter')
      await expect(head).toBeFocused()
    }
    await expect(head).toHaveAttribute('aria-pressed', 'true')
    await expect(order(page).locator('[aria-live]')).toHaveText(
      'Sorted by ' + column + ', ' + direction,
    )
    await expect(names(page)).toHaveText(rows.split(' '))
    await expect(picks(page)).toHaveText(original, { useInnerText: true })
    await expect(button(page, 'Plan info')).toHaveAttribute('aria-expanded', 'true')
    await expect(button(page, 'Shortlist Reward')).toHaveAttribute('aria-pressed', 'true')
  }
  await button(page, 'Evening boost').click()
  await expect(names(page)).toHaveText(['Discount', 'Reward', 'Closed', 'Disputed'])
  await expect(page.locator('.reference')).toContainText('Outside filters')
  await expect(picks(page).locator('.saving')).toHaveText([
    'Save $69.43 over the year vs Base',
    'Save $0.47 over Oct–Mar vs Base',
    'Save $100.02 over Apr–Sep vs Base',
  ])
  await button(page, 'Clear filters').click()
  await button(page, 'System settings').click()
  await page.getByRole('slider', { name: 'Minimum battery charge' }).fill('20')
  await expect(order(page)).toContainText('Sorted by Winter, descending')
  await expect(button(page, 'Plan info')).toHaveAttribute('aria-expanded', 'true')
  await expect(reward).toContainText('REWARD1@EME')
  await accessible(page)
  offline()
})

test('Keep the match count, four headings and first Buy and Sell bands together after filtering', async ({
  page,
}, info) => {
  const offline = await open(page, story)
  await includeAllRates(page)
  const matches = page.locator('.matches')
  const first = page.getByRole('article', { name: 'Export' })
  const free = button(page, 'Free charging')
  for (const width of info.project.use.hasTouch ? [390, 320] : [1280, 1434]) {
    await page.setViewportSize({ width, height: 844 })
    await expect(matches).toContainText('9 of 9')
    const initial = await picks(page).textContent()
    await free.click()
    await expect(matches).toContainText('6 of 9')
    await expect(matches).toHaveClass(/active/)
    await expect(picks(page)).toHaveText(initial!)
    await expect(first.locator('.track strong')).toHaveText(['Buy', 'Sell'])
    await expect(first.locator('.track').last()).toContainText('10¢')
    await expect(page.getByRole('article', { name: 'Reward' }).locator('.boost')).toHaveAttribute(
      'title',
      /18:00–21:00.*15¢.*2 kWh.*5¢/,
    )
    for (const part of [
      matches,
      free,
      order(page),
      first.locator('.track').last(),
      first.locator('.annual'),
    ]) {
      await expect(part).toBeInViewport({ ratio: 1 })
    }
    const sizes = await page
      .locator('.settings button,.head button,.toggle,.reference button,.choices label')
      .evaluateAll((elements) => elements.map((el) => el.getBoundingClientRect().height))
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44)
    await button(page, 'Clear filters').click()
    await expect(free).toBeFocused()
  }
  offline()
})

test('Tariff answers survive resets and panel changes without granting a whole-home price', async ({
  page,
}) => {
  const offline = await open(page, story)
  const household = page.getByRole('button', { name: /^Household settings/ })
  await household.click()
  const rates = page.getByRole('group', { name: 'Usage rates' })
  const loads = page.getByRole('group', { name: 'Controlled load' })
  const timed = rates.getByRole('radio', { name: 'Time of use' })
  await expect(timed).toBeChecked()
  await expect(names(page)).toHaveCount(6)
  await loads.getByRole('radio', { name: 'Yes' }).check()
  await expect(picks(page)).toHaveCount(0)
  await expect(page.locator('article .columns.comparing')).toHaveCount(0)
  await expect(page.locator('article .track')).toHaveCount(12)
  await button(page, 'Export').click()
  await expect(button(page, 'Calculations')).toHaveCount(0)
  await expect(page.getByLabel('Charging instructions')).toHaveCount(0)
  await button(page, 'Reset usage').click()
  await button(page, 'System settings').click()
  const grid = page.getByRole('spinbutton', { name: 'Grid import in kW' })
  await grid.fill('101')
  await household.click()
  await expect(button(page, 'System settings Check limits')).toBeVisible()
  await expect(timed).toBeChecked()
  await expect(loads.getByRole('radio', { name: 'Yes' })).toBeChecked()
  await loads.getByRole('radio', { name: 'No' }).check()
  await expect(picks(page)).toContainText('Save $412.57')
  await rates.getByRole('radio', { name: 'Single rate' }).check()
  await expect(names(page)).toHaveCount(0)
  await expect(picks(page)).toHaveCount(0)
  await button(page, 'Show all plans').click()
  await expect(rates.getByRole('radio', { name: 'Any' })).toBeChecked()
  await expect(names(page)).toHaveCount(9)
  await expect(button(page, 'Export')).toHaveAttribute('aria-expanded', 'true')
  await button(page, 'System settings Check limits').click()
  await expect(grid).toHaveValue('101')
  await button(page, 'Reset settings').click()
  await expect(grid).toHaveValue('')
  await expect(page.locator('.reference')).toContainText('Base')
  await accessible(page)
  offline()
})

test('Start without a reference, then find one outside the filters without changing the matches', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--without-current-plan')
  await expect(picks(page).getByRole('definition')).toHaveCount(3)
  await expect(picks(page).locator('.saving')).toHaveCount(0)
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await includeAllRates(page)
  const closed = page.getByRole('article', { name: 'Closed' })
  await expect(closed.locator('.track strong')).toHaveText(['Buy', 'Sell'])
  await expect(closed.locator('.track').first()).toContainText('No purchase rates shown')
  await button(page, 'Evening boost').click()
  const add = button(page, 'Add my current plan')
  await add.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('combobox')).toBeFocused()
  await expect(dialog.getByRole('textbox')).toHaveCount(0)
  await dialog.getByRole('combobox').selectOption({ label: 'example' })
  await dialog.getByRole('textbox').fill('Base')
  await expect(dialog.getByRole('button', { name: /Use Base/ })).toContainText('Outside filters')
  await dialog.getByRole('button', { name: /Use Base/ }).click()
  await expect(page.locator('.reference')).toContainText('Outside filters')
  await expect(picks(page).locator('.saving').last()).toHaveText(
    'Save $100.02 over Apr–Sep vs Base',
  )
  await expect(names(page)).toHaveText(['Reward', 'Discount', 'Closed', 'Disputed'])
  await page.locator('.reference button').click()
  await button(page, 'Clear current plan').click()
  await expect(add).toBeFocused()
  await expect(picks(page).locator('.saving')).toHaveCount(0)
  await expect(names(page)).toHaveText(['Reward', 'Discount', 'Closed', 'Disputed'])
  offline()
})

test('Open settings fit beside edited badges at phone width with doubled text', async ({
  page,
}, info) => {
  const offline = await open(page, story, info.project.use.hasTouch)
  await page.setViewportSize({ width: 320, height: 844 })
  await button(page, 'Household settings').click()
  await page.getByRole('slider', { name: /Overnight/ }).fill('12')
  await page.getByRole('radio', { name: 'Custom' }).press('Space')
  await expect(button(page, 'Close preferences')).toHaveAttribute('aria-expanded', 'true')
  await expect(button(page, 'Household settings Edited')).toBeVisible()
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  for (const panel of ['System settings', 'Household settings', 'Adjust preferences']) {
    await page.getByRole('button', { name: new RegExp('^' + panel) }).click()
    const issues = await page.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll(
          '.settings button,.panel,.panel fieldset,.panel label,.reference button,.choices label',
        ),
      ]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName),
    )
    expect(issues).toEqual([])
  }
  await accessible(page)
  offline()
})
