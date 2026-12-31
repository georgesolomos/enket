import { test, expect } from '@playwright/test'
import { open, accessible } from './fixture.ts'

for (const [story, period, amount, detail] of [
  ['annual-cost', 'Per year', '$1,217.35', 'Estimated cost'],
  ['known-zero', 'Winter/day', '$0.00', 'Estimated cost'],
  ['summer-credit', 'Summer/day', '−$1.99', 'Estimated credit'],
  ['small-credit', 'Summer/day', 'Under 1¢', 'Estimated credit'],
  ['small-charge', 'Winter/day', 'Under 1¢', 'Estimated cost'],
  ['missing-credit', 'Per year', 'Unavailable', 'Confirm export credit and dates'],
  ['no-estimate', 'Per year', 'Unavailable', ''],
] as const) {
  test('Cost display · ' + story, async ({ page }) => {
    const offline = await open(page, 'components-cost-display--' + story)
    const root = page.locator('#storybook-root')
    await expect(root.getByRole('term')).toHaveText(period)
    const value = root.getByRole('definition')
    await expect(value.locator('strong')).toHaveText(amount)
    if (detail) await expect(value.locator('small')).toHaveText(detail)
    if (amount === 'Unavailable') await expect(value).not.toContainText(/\$|¢/)
    await accessible(page)
    offline()
  })
}

test('A partial year keeps the daily estimates and explains the missing annual price', async ({
  page,
}) => {
  const offline = await open(page, 'components-plan-costs--partial-year')
  const costs = page.getByRole('group', { name: 'Indicative costs' })
  await expect(costs.getByRole('term')).toHaveText(['Summer/day', 'Winter/day', 'Per year'])
  await expect(costs.locator('strong')).toHaveText(['−$1.99', '$1.50', 'Unavailable'])
  await expect(costs.locator('small')).toHaveText([
    'Estimated credit',
    'Estimated cost',
    'Offer ends during the year',
  ])
  await accessible(page)
  offline()
})

for (const [story, labels] of [
  ['current-plan', ['Current plan']],
  ['shortlisted', ['Shortlisted', 'Check eligibility']],
  ['kept-version', ['Kept version', 'Check eligibility']],
  ['current-outside-filters', ['Current plan', 'Outside filters']],
  ['kept-and-shortlisted', ['Shortlisted', 'Kept version', 'Outside filters', 'Check eligibility']],
  ['for-review-only', ['For review only']],
  ['before-review', ['Current plan', 'Shortlisted', 'Review newer than comparison']],
] as const) {
  test('Plan status · ' + story, async ({ page }) => {
    const offline = await open(page, 'components-plan-status--' + story)
    const root = page.locator('#storybook-root')
    await expect(root.locator('span')).toHaveText([...labels])
    await expect(root.getByRole('button')).toHaveCount(0)
    await accessible(page)
    offline()
  })
}

for (const story of [
  'plan-status--kept-and-shortlisted',
  'plan-costs--missing-supply',
  'plan-costs--seasonal-credit',
]) {
  test(story + ' · readable at 320 px and double text size', async ({ page }, info) => {
    const offline = await open(page, 'components-' + story, info.project.name === 'phone')
    await page.setViewportSize({ width: 320, height: 844 })
    for (const size of [16, 32]) {
      const problems = await page.locator('#storybook-root').evaluate((root, px) => {
        document.documentElement.style.fontSize = px + 'px'
        return [document.documentElement, root, ...root.querySelectorAll('span,dl,dt,dd,small')]
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.tagName)
      }, size)
      expect(problems).toEqual([])
    }
    await accessible(page)
    offline()
  })
}
