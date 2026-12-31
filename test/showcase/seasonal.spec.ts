import { expect, test, type Page } from '@playwright/test'
import { accessible, open } from './fixture.ts'

const chart = (page: Page) => page.getByRole('region', { name: 'Cost by season' })
const plans = (page: Page) => chart(page).getByRole('listitem')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('Whole-season differences follow the picks even when the winter plan drops to third', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--cost-by-season')
  const graph = chart(page)
  await expect(graph).toBeInViewport()
  await expect(plans(page).locator('strong')).toHaveText([
    'Export',
    'Reward',
    'Discount',
    'Base',
    'Free',
  ])
  await expect(plans(page).first()).toMatchAriaSnapshot(`
    - listitem:
      - strong: Export
      - text: Summer −$2.76 Winter $1.04
  `)
  await expect(graph).toContainText('Export costs $343.13 less than Reward over the year.')
  await expect(graph).toContainText('Reward costs $101.15 less than Export over winter (Apr–Sep).')
  await expect(graph).toContainText('eligibility, fees, and whether you can return')
  // A summer credit and winter charge meet at the same zero on every row.
  const positions = await plans(page).evaluateAll((rows) =>
    rows.map((row) => {
      const credit = row.querySelector('.summer')!.getBoundingClientRect()
      const cost = row.querySelector('.winter')!.getBoundingClientRect()
      return { credit: credit.right, cost: cost.left, shortest: Math.min(credit.width, cost.width) }
    }),
  )
  const zero = positions[0]!.credit
  for (const { credit, cost, shortest } of positions) {
    expect(Math.abs(credit - zero)).toBeLessThanOrEqual(1)
    expect(Math.abs(cost - zero)).toBeLessThanOrEqual(1)
    expect(shortest).toBeGreaterThan(0)
  }
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('Space')
  await expect(plans(page).locator('strong')).toHaveText([
    'Export',
    'Discount',
    'Reward',
    'Base',
    'Free',
  ])
  await expect(graph).toContainText('Reward costs $110.68 less than Export over winter')
  await page.getByRole('button', { name: /^Winter/ }).click()
  await expect(plans(page).first()).toContainText('Reward')
  await expect(graph).toContainText('Reward costs $110.68 less than Export over winter')
  await accessible(page)
  offline()
})

test('Filter to a close pair and offer less stored solar without changing the reference', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--quick-filters')
  const graph = chart(page)
  await expect(plans(page).filter({ hasText: 'Base' })).toContainText('Current plan')
  await button(page, 'Free charging').click()
  await button(page, 'Evening boost').click()
  await expect(plans(page)).toHaveCount(2)
  const picks = page.getByRole('region', { name: 'Plan picks' })
  await expect(picks).toContainText('$27.99 less than Discount')
  await expect(picks).toContainText('cheaper plan changes with the season')
  await expect(graph).not.toContainText('Base')
  await expect(graph).toContainText(
    'Reward costs $27.99 less than Discount over the year. Close estimate.',
  )
  await expect(graph).toContainText('Discount costs $31.06 less than Reward over summer (Oct–Mar).')
  await button(page, 'Adjust preferences').click()
  await page.getByRole('slider', { name: 'Spare stored solar to sell' }).fill('25')
  await expect(graph).toContainText('Reward matches the lowest cost in both seasons.')
  await expect(graph).not.toContainText('switching twice')
  await expect(page.locator('.reference')).toContainText('Base')
  await button(page, 'Shortlist Reward').click()
  await button(page, 'Shortlist · 1').click()
  await expect(graph).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Plan picks' })).not.toContainText(
    'Close yearly estimates',
  )
  offline()
})

test('A summer tie does not justify switching and a held winter removes the comparison', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--winter')
  const graph = chart(page)
  await expect(graph).toContainText('Timed matches the lowest cost in both seasons.')
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(graph).toContainText(
    'Steady costs $18.08 less than Timed over the year. Close estimate.',
  )
  await expect(graph).toContainText('Switching wouldn’t lower')
  await button(page, 'System settings').click()
  await page.getByRole('spinbutton', { name: 'Grid import in kW' }).fill('4')
  await expect(graph).toHaveCount(0)
  await expect(page.getByRole('article', { name: 'Timed' })).toContainText('Unavailable')
  offline()
})
