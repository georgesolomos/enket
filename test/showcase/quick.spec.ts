import { expect, test, type Page } from '@playwright/test'
import { accessible, open } from './fixture.ts'

const story = 'plan-comparison--quick-filters'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const picks = (page: Page) => page.getByRole('region', { name: 'Plan picks' })
const savings = (page: Page) => picks(page).locator('.saving').first()
const periodSavings = (page: Page) => picks(page).locator('.saving')
const plan = (page: Page, name: string) => page.getByRole('article', { name, exact: true })

test('All sixteen filter combinations keep the rows, annual pick and savings together', async ({
  page,
}, info) => {
  const offline = await open(page, story)
  const url = page.url()
  const group = page.getByRole('group', { name: 'Combine filters' })
  await expect(group.getByRole('button', { pressed: false })).toHaveCount(4)
  await expect(page.locator('.matches')).toHaveText('9 of 9 plans 5 yearly estimates')
  await expect(page.getByRole('button', { name: 'Plan preferences' })).toHaveCount(0)
  await button(page, 'Shortlist Discount').click()
  await button(page, 'Shortlist Free').click()
  const vpp = button(page, 'No required VPP')
  const free = button(page, 'Free charging')
  const boost = button(page, 'Evening boost')
  const shortlist = button(page, 'Shortlist · 2')
  // Each row changes one selection. Free requires a VPP check. Reward is optional.
  const all = 'Export Reward Discount Base Free Circuit Closed Disputed Managed'
  const daytime = 'Export Reward Discount Base Free Circuit'
  const evening = 'Reward Discount Closed Disputed'
  const both = 'Reward Discount'
  const annual = picks(page).getByRole('definition').first()
  for (const [change, names, winner, gap] of [
    [null, all, 'Export', '$412.57'],
    [vpp, 'Export Reward Discount Base Circuit Closed Disputed', 'Export', '$412.57'],
    [free, 'Export Reward Discount Base Circuit', 'Export', '$412.57'],
    [vpp, daytime, 'Export', '$412.57'],
    [boost, both, 'Reward', '$69.43'],
    [vpp, both, 'Reward', '$69.43'],
    [free, evening, 'Reward', '$69.43'],
    [vpp, evening, 'Reward', '$69.43'],
    [shortlist, 'Discount', 'Discount', '$41.44'],
    [vpp, 'Discount', 'Discount', '$41.44'],
    [free, 'Discount', 'Discount', '$41.44'],
    [vpp, 'Discount', 'Discount', '$41.44'],
    [boost, 'Discount Free', 'Discount', '$41.44'],
    [vpp, 'Discount', 'Discount', '$41.44'],
    [free, 'Discount', 'Discount', '$41.44'],
    [vpp, 'Discount Free', 'Discount', '$41.44'],
  ] as const) {
    if (change) {
      if (info.project.use.hasTouch) await change.tap()
      else await change.press('Space')
    }
    const expected = names.split(' ')
    await expect(page.getByRole('article').getByRole('heading', { level: 3 })).toHaveText(expected)
    await expect(page.locator('.matches')).toContainText(expected.length + ' of 9')
    await expect(annual).toContainText(winner)
    await expect(savings(page)).toContainText('vs Base')
    await expect(savings(page)).toContainText('Save ' + gap + ' over the year')
    await expect(page.locator('.reference')).toContainText('Base')
    await expect(page.locator('.reference').getByText('Outside filters')).toHaveCount(
      Number(!expected.includes('Base')),
    )
  }
  await button(page, 'Clear filters').click()
  await expect(shortlist).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('article')).toHaveCount(9)
  await expect(annual).toContainText('Export')
  await accessible(page)
  expect(page.url()).toBe(url)
  offline()
})

test('Evening boost changes both seasonal advice and the yearly choice while preserving an open row', async ({
  page,
}) => {
  const offline = await open(page, story)
  const periods = picks(page).getByRole('definition')
  await expect(periods.nth(1)).toContainText('Export')
  await expect(periods.nth(2)).toContainText('Reward')
  await button(page, 'Export').click()
  await button(page, 'Evening boost').click()
  await expect(plan(page, 'Export')).toHaveCount(0)
  await expect(periods.nth(1)).toContainText('Discount')
  await expect(periods.nth(2)).toContainText('Reward')
  await expect(picks(page).getByRole('note')).toHaveCount(0)
  await button(page, 'Open Discount details · Summer').click()
  await expect(button(page, 'Discount')).toBeFocused()
  await expect(plan(page, 'Discount').getByRole('note')).toContainText('Does Discount pay')
  await button(page, 'Open Reward details · Winter').click()
  await expect(button(page, 'Reward')).toBeFocused()
  await expect(plan(page, 'Reward')).toContainText('Winter charging with Reward')
  await expect(plan(page, 'Reward').getByRole('note')).toContainText('Does Reward pay')
  await expect(plan(page, 'Closed')).toContainText('Closed to new customers')
  await expect(plan(page, 'Disputed')).toContainText('Enrolment disputed')
  await button(page, 'Free charging').click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await button(page, 'No required VPP').click()
  await expect(plan(page, 'Reward')).toContainText('Optional VPP')
  const filters = page.locator('.filters')
  await expect(filters.locator('[aria-live="polite"]')).toHaveText(
    '2 of 9 plans 2 yearly estimates',
  )
  const group = filters.getByRole('group', { name: 'Combine filters' })
  expect(await filters.locator('.buttons').evaluate((el) => el.clientHeight)).toBe(
    await group.evaluate((el) => el.clientHeight),
  )
  await button(page, 'Clear filters').click()
  await expect(button(page, 'Export')).toHaveAttribute('aria-expanded', 'true')
  await expect(periods.nth(1)).toContainText('Export')
  offline()
})

test('No matches means no pick, no silent fallback and no lost household edits', async ({
  page,
}) => {
  const offline = await open(page, story)
  await button(page, 'Household settings').click()
  const debit = page.getByLabel('Use direct debit')
  await debit.uncheck()
  await button(page, 'Shortlist Free').click()
  await button(page, 'Shortlist · 1').click()
  await expect(savings(page)).toContainText('Same cost')
  await expect(debit).toHaveCount(0)
  await button(page, 'No required VPP').click()
  await expect(page.getByText('No starred plans match these filters.')).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(0)
  await expect(picks(page)).toHaveCount(0)
  await expect(savings(page)).toHaveCount(0)
  await expect(page.locator('.reference')).toContainText('Base')
  await button(page, 'Show all plans').click()
  await expect(button(page, 'Free charging')).toBeFocused()
  await expect(button(page, 'Shortlist Free')).toHaveAttribute('aria-pressed', 'true')
  await expect(debit).not.toBeChecked()
  await expect(picks(page)).toContainText('Export')
  await button(page, 'Shortlist · 1').click()
  await button(page, 'Shortlist Free').click()
  await expect(button(page, 'Shortlist · 0')).toBeFocused()
  await expect(picks(page)).toHaveCount(0)
  await expect(page.getByText('No plans starred.')).toBeVisible()
  offline()
})

test('A filtered-out current plan can cost less than the sole match', async ({ page }) => {
  const offline = await open(page, 'plan-comparison--against-current')
  await button(page, 'Evening boost').click()
  await expect(picks(page)).toContainText('Staying on Sun Saver costs less')
  await expect(picks(page)).toContainText('Only match')
  await expect(savings(page)).toContainText('$77.69 more over the year')
  await expect(page.getByRole('article')).toHaveCount(1)
  await button(page, 'Battery preferences').click()
  await page.getByRole('radio', { name: 'Never' }).check()
  await button(page, 'Free charging').click()
  await expect(page.getByRole('radio', { name: 'Never' })).toBeChecked()
  await button(page, 'Evening Boost').click()
  await expect(plan(page, 'Evening Boost').getByLabel('Charging instructions')).toHaveCount(0)
  await button(page, 'Clear filters').click()
  await expect(page.getByRole('radio', { name: 'Never' })).toBeChecked()
  offline()
})

test('Unpriced matches and a current plan alone never create a switch saving', async ({ page }) => {
  const offline = await open(page, story)
  await button(page, 'Shortlist Managed').click()
  await button(page, 'Shortlist · 1').click()
  await expect(picks(page)).toContainText('Unavailable')
  await expect(picks(page)).not.toContainText(/Annual pick|Winter pick|Summer pick/)
  await expect(picks(page)).toContainText('Yearly saving unavailable')
  await expect(plan(page, 'Managed')).toContainText('Monthly allowance unknown')
  await button(page, 'Clear filters').click()
  await button(page, 'Shortlist Managed').click()
  await button(page, 'Shortlist Base').click()
  await button(page, 'Shortlist · 1').click()
  await expect(picks(page)).toContainText('Only match')
  await expect(savings(page)).toHaveText('Current plan')
  await expect(plan(page, 'Base')).toHaveCount(1)
  offline()
})

test('A better outside benchmark is distinct from the lowest matching cost', async ({ page }) => {
  const offline = await open(page, story)
  await page.getByRole('button', { name: 'Change current plan' }).click()
  await page.getByRole('button', { name: /Use Export/ }).click()
  await button(page, 'Evening boost').click()
  await expect(picks(page)).toContainText('Staying on Export costs less')
  await expect(periodSavings(page)).toContainText([
    '$343.13 more over the year',
    '$413.22 more over Oct–Mar',
    'Save $101.15 over Apr–Sep',
  ])
  await expect(picks(page).getByRole('definition').first()).toContainText('Reward')
  await expect(savings(page)).toContainText('$343.13 more over the year')
  await expect(plan(page, 'Export')).toHaveCount(0)
  await button(page, 'Clear filters').click()
  await expect(picks(page)).toContainText('Annual')
  await expect(picks(page).getByRole('definition').first()).toContainText('Export')
  offline()
})
