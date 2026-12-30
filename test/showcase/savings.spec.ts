import { expect, test, type Page } from '@playwright/test'
import { accessible, open } from './fixture.ts'

const summary = (page: Page) => page.getByRole('region', { name: 'Estimated savings' })

for (const [story, value, note] of [
  ['save', '$103.89 less', ''],
  ['pay-more', '$77.69 more', ''],
  ['current-plan', 'Current plan', ''],
  ['close', '$18.08 more', 'Close estimate'],
  ['exact-tie', 'Same cost', ''],
  ['under-one-cent', 'Under 1¢ less', 'Close estimate'],
  ['missing-credit', 'Unavailable', 'Confirm export credit and dates'],
] as const) {
  test('Annual saving · ' + story, async ({ page }) => {
    const offline = await open(page, 'components-annual-saving--' + story)
    await expect(page.getByRole('term')).toHaveText('Per year vs current')
    const result = page.getByRole('definition')
    await expect(result.locator('strong')).toHaveText(value)
    await expect(result.locator('small')).toHaveText(note ? [note] : [])
    await accessible(page)
    offline()
  })
}

for (const [story, heading, annual, summer, winter] of [
  ['second-timer', 'Timed vs Steady', '$103.89 less a year', 'Same cost', '$103.89 less'],
  ['midday-only', 'Timed vs Steady', '$18.08 more a year', 'Same cost', '$18.08 more'],
  ['two-credits', 'Evening Boost vs Sun Saver', '$77.69 more a year', '$4.49 more', '$73.20 more'],
  [
    'seasonal-reversal',
    'Evening Boost vs Sun Saver',
    '$209.64 less a year',
    '$282.84 less',
    '$73.20 more',
  ],
  [
    'household-rates',
    'Sun Saver vs your household rates',
    '$36.50 less a year',
    '$18.20 less',
    '$18.30 less',
  ],
  [
    'exact-tie',
    'Sun Saver vs your household rates',
    'Same cost for the year',
    'Same cost',
    'Same cost',
  ],
  [
    'earlier-version',
    /1 Dec 2026 vs .*1 July 2026/,
    '$1,922.17 less a year',
    '$706.68 less',
    '$1,215.49 less',
  ],
] as const) {
  test('Savings summary · ' + story, async ({ page }) => {
    const offline = await open(page, 'components-savings-summary--' + story)
    const region = summary(page)
    await expect(region.getByRole('heading')).toHaveText(heading)
    await expect(region).toContainText(annual)
    await expect(region.getByRole('term')).toHaveText(['Summer total', 'Winter total'])
    await expect(region.getByRole('definition')).toHaveText([summer, winter])
    if (story === 'seasonal-reversal') {
      await expect(region).toContainText('stay on one plan all year')
      await expect(region.getByRole('note')).toContainText('stored solar rate on Evening Boost')
    } else await expect(region).not.toContainText('changes with the season')
    if (story === 'exact-tie') await expect(region).not.toContainText(/Close|less|more/)
    if (story === 'midday-only')
      await expect(region).toContainText('Less than $50.00 apart before rounding')
    await accessible(page)
    offline()
  })
}

for (const [story, reason] of [
  ['missing-credit', 'Confirm export credit and dates'],
  ['closed-alternative', 'Closed to new customers'],
] as const) {
  test('Savings withheld · ' + story, async ({ page }) => {
    const offline = await open(page, 'components-savings-summary--' + story)
    await expect(summary(page)).toContainText('Yearly saving unavailable')
    await expect(summary(page)).toContainText(reason)
    await expect(summary(page)).not.toContainText(/\$|¢|total|Close estimate|top-ups/)
    await accessible(page)
    offline()
  })
}

test('Changing the current version reverses the sign and clearing it restores yearly prices', async ({
  page,
}, info) => {
  const offline = await open(page, 'plan-comparison--against-current')
  const region = summary(page)
  const boost = page.getByRole('article', { name: 'Evening Boost' })
  const sun = page.getByRole('article', { name: 'Sun Saver' })
  await expect(region).toHaveAttribute('aria-live', 'polite')
  await expect(region).toContainText('$77.69 more a year')
  await expect(boost.getByRole('definition').last()).toHaveText('$77.69 more')
  await page.getByRole('radio', { name: 'Balanced' }).press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Maximise earnings' })).toBeFocused()
  await expect(region).toContainText('$209.64 less a year')
  await expect(boost.getByRole('definition').last()).toHaveText('$209.64 less')
  await expect(page.getByRole('note')).toHaveCount(1)
  await expect(sun.getByRole('definition').last()).toHaveText('Current plan')
  const edit = page.getByRole('button', { name: 'Change current plan' })
  if (info.project.use.hasTouch) await edit.tap()
  else await edit.press('Enter')
  await page.getByRole('button', { name: /Use Evening Boost/ }).click()
  await expect(edit).toBeFocused()
  await expect(region.getByRole('heading')).toHaveText('Sun Saver vs Evening Boost')
  await expect(sun.getByRole('definition').last()).toHaveText('$209.64 more')
  await expect(region.getByRole('definition')).toHaveText(['$282.84 more', '$73.20 less'])
  await edit.click()
  await page.getByRole('button', { name: 'Clear current plan' }).click()
  await expect(region).toHaveCount(0)
  await expect(sun.getByRole('definition').last()).toContainText('−$142.54')
  await expect(boost.getByRole('definition').last()).toContainText('−$352.18')
  await accessible(page)
  offline()
})

test('Enter cents offline, confirm zero, edit and shortlist without changing the overall pick', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--solar-and-battery')
  const url = page.url()
  const region = summary(page)
  const sun = page.getByRole('article', { name: 'Sun Saver' })
  await expect(region).toHaveCount(0)
  await page.getByRole('button', { name: 'Add my current plan' }).click()
  await page.getByRole('button', { name: 'Enter or edit rates' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Daily supply ($/day)').fill('1.25')
  await dialog.getByLabel('Ordinary rate (¢/kWh)').fill('30')
  const apply = dialog.getByRole('button', { name: 'Use household rates' })
  const edit = page.getByRole('button', { name: 'Change current plan' })
  const credit = dialog.getByLabel('Solar feed-in (¢/kWh)')
  await apply.click()
  await expect(region).toContainText('Confirm export credit and dates')
  await expect(region).not.toContainText('$')
  await expect(sun.getByRole('definition').last()).toContainText('−$142.54')
  await edit.click()
  await credit.fill('0')
  await apply.click()
  await expect(region).toContainText('$1,374.61 less a year')
  await page.getByRole('button', { name: 'Household usage' }).click()
  await page.getByRole('slider', { name: /Overnight/ }).fill('12')
  await expect(region).toContainText('$1,700.88 less a year')
  await page.getByRole('button', { name: 'Reset usage' }).click()
  await expect(region).toContainText('$1,374.61 less a year')
  await edit.click()
  await credit.fill('7')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(region).toContainText('$1,374.61 less a year')
  await edit.click()
  await credit.fill('7')
  await apply.click()
  await expect(region).toContainText('$830.57 less a year')
  await expect(sun.getByRole('definition').last()).toHaveText('$830.57 less')
  await page.getByRole('button', { name: 'Shortlist Evening Boost' }).click()
  await page.getByRole('button', { name: 'Shortlist · 1' }).click()
  await expect(region).toContainText('Evening Boost vs your household rates')
  await expect(region).toContainText('$752.87 less a year')
  await expect(page.getByRole('region', { name: 'Plan picks and charging' })).toContainText(
    'Sun Saver',
  )
  await expect(page).toHaveURL(url)
  await accessible(page)
  offline()
})

test('Winter · the second timer changes whether switching pays', async ({ page }) => {
  const offline = await open(page, 'plan-comparison--winter')
  await page.getByRole('button', { name: 'Add my current plan' }).click()
  await page.getByRole('combobox').selectOption({ label: 'example' })
  await page.getByRole('button', { name: /Use Steady/ }).press('Enter')
  const region = summary(page)
  await expect(region).toContainText('$103.89 less a year')
  await expect(region).toContainText('schedule paid top-ups')
  await page.getByRole('radio', { name: 'Balanced' }).press('ArrowLeft')
  await expect(region).toContainText('$18.08 more a year')
  await expect(region).not.toContainText('paid top-ups')
  await expect(page.getByRole('article', { name: 'Timed' })).toContainText('Close estimate')
  await accessible(page)
  offline()
})

test('Long version names and totals fit with doubled text', async ({ page }, info) => {
  const offline = await open(
    page,
    'components-savings-summary--earlier-version',
    info.project.name === 'phone',
  )
  await page.setViewportSize({ width: 320, height: 844 })
  const issues = await summary(page).evaluate((region) => {
    document.documentElement.style.fontSize = '200%'
    return [document.documentElement, region, ...region.querySelectorAll('h2,p,div,dl,dt,dd')]
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => e.tagName)
  })
  expect(issues).toEqual([])
  offline()
})
