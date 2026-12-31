import { expect, test, type Page } from '@playwright/test'
import { accessible } from '../showcase/fixture.ts'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const picks = (page: Page) => page.getByRole('region', { name: 'Plan picks' })
const savings = (page: Page) => picks(page).locator('.saving').first()
// Some examples deliberately include offers with incomplete purchase rates.
export async function includeAllRates(page: Page) {
  await button(page, 'Household settings').click()
  await page.getByRole('radio', { name: 'Any', exact: true }).check()
  await button(page, 'Household settings').click()
  await expect(button(page, 'Household settings Edited')).toBeVisible()
}

export async function checkFilters(page: Page) {
  await includeAllRates(page)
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
      if (test.info().project.use.hasTouch) await change.tap()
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
}
