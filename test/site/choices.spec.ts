import { expect } from '@playwright/test'
import { winter as winterEdition } from '../fixtures/comparison.ts'
import { checkFilters, includeAllRates } from '../helpers/filters.ts'
import { pin } from '../helpers/households.ts'
import { test, button, enter } from './fixture.ts'

test('All sixteen filter combinations preserve exact Base savings offline', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await pin(page, 'Base')
  await page.context().setOffline(true)
  await checkFilters(page)
  await button(page, 'Shortlist · 2').click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await button(page, 'Shortlist Discount').click()
  await button(page, 'Shortlist Free').click()
  await expect(page.getByRole('article')).toHaveCount(0)
  await button(page, 'Show all plans').click()
  await expect(page.getByRole('article')).toHaveCount(9)
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

test('Five stars narrow to four, three, and two exact alternatives with joint leaders', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await pin(page, 'Base')
  await includeAllRates(page)
  for (const name of ['Base', 'Free', 'Reward', 'Export', 'Managed'])
    await button(page, 'Shortlist ' + name).click()
  await button(page, 'Shortlist · 5').click()
  await button(page, 'Compare shortlisted plans').click()
  const pick = (name: string) =>
    page.getByRole('dialog').getByRole('checkbox', { name: new RegExp('^' + name + ' ') })
  for (const name of ['Base', 'Free', 'Reward', 'Managed']) await pick(name).check()
  await expect(pick('Export')).toBeDisabled()
  await button(page, 'Compare').click()
  const table = page.getByRole('table', { name: 'Shortlisted plans' })
  await expect(table.getByRole('columnheader')).toHaveCount(5)
  await expect(table.getByText('Equal lowest estimate')).toHaveCount(2)
  await expect(table).toContainText('$30.26 cost')
  await expect(table).not.toContainText('EXPORT1@EME')
  await button(page, 'Choose plans').click()
  await pick('Reward').uncheck()
  await button(page, 'Compare').click()
  await expect(table.getByRole('columnheader')).toHaveCount(4)
  await expect(
    table.getByRole('row', { name: /Yearly estimate/ }).getByText('Equal lowest estimate'),
  ).toHaveCount(2)
  await button(page, 'Choose plans').click()
  await pick('Free').uncheck()
  await button(page, 'Compare').click()
  await expect(page.getByRole('heading', { name: 'Head to head' })).toBeFocused()
  await expect(table).not.toContainText(/less over|Lowest estimate|Same cost/)
  await button(page, 'Back to shortlist').click()
  await expect(button(page, 'Shortlist · 5')).toBeVisible()
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

test('The third-ranked winter winner and its exact difference survive sorting and edits', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await button(page, 'Reward').click()
  const graph = page.getByRole('region', { name: 'Cost by season' })
  const plans = graph.getByRole('listitem')
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('Space')
  await expect(plans.nth(2)).toContainText('Reward')
  await expect(graph).toContainText('Reward costs $110.68 less than Export over winter')
  await page.getByRole('button', { name: /^Winter/ }).click()
  await expect(plans.first()).toContainText('Reward')
  await expect(graph).toContainText('$110.68 less')
  await expect(button(page, 'Reward')).toHaveAttribute('aria-expanded', 'true')
  await button(page, 'System settings').click()
  const limit = page.getByRole('spinbutton', { name: 'Grid export in kW' })
  await limit.fill('1')
  await limit.fill('10')
  await limit.fill('0')
  await expect(page.getByLabel('Plan features')).toContainText('$0.80 daily reward')
  await expect(page.getByRole('region', { name: 'Plan picks' }).locator('dd')).toHaveText([
    /Reward/,
    /Reward/,
    /Reward/,
  ])
  await expect(graph).not.toContainText('$110.68')
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

test('Exact ID, manual GST-inclusive prices, payment choices, and household use stay editable', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await button(page, 'Add my current plan').click()
  await page.getByRole('combobox').selectOption({ label: 'example' })
  await button(page, 'Find by plan ID').click()
  const id = page.getByRole('textbox', { name: 'Exact plan ID' })
  await id.fill('BASE1')
  await expect(page.getByRole('dialog')).toContainText('No match')
  await id.fill('BASE1@EME')
  await page.getByRole('button', { name: /Use Base/ }).click()
  const row = page.getByRole('article', { name: 'Discount', exact: true })
  await expect(row).toContainText('$41.44 less')
  await button(page, 'Household settings').click()
  await page.getByRole('checkbox', { name: 'Use direct debit' }).uncheck()
  await expect(row).not.toContainText('$41.44 less')
  const winter = page.getByRole('slider', { name: /Winter midday/ })
  await winter.fill('14.8')
  await page.getByRole('button', { name: /Change Current plan/i }).click()
  await button(page, 'Enter or edit rates').click()
  await expect(page.getByRole('dialog')).toContainText('Include GST in supply and buy rates.')
  await page.getByRole('textbox', { name: 'Daily supply' }).fill('1.25')
  await page.getByRole('textbox', { name: 'Ordinary rate' }).fill('30')
  await page.getByRole('textbox', { name: 'Solar feed-in' }).fill('0')
  await button(page, 'Use household rates').click()
  await expect(page.locator('.reference')).toContainText('My plan')
  await expect(page.getByRole('region', { name: 'Plan picks' })).toContainText(
    'vs your household rates',
  )
  await expect(winter).toHaveValue('14.8')
  await expect(page.getByRole('checkbox', { name: 'Use direct debit' })).not.toBeChecked()
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

test('Skipping the second winter timer favours Steady while the early rate stays listed', async ({
  page,
  site,
}) => {
  site.catalogue.clear()
  for (const [path, body] of await winterEdition()) site.catalogue.set(path, body)
  await enter(page, '5000', false, true)
  const picks = page.getByRole('region', { name: 'Plan picks' })
  await expect(picks).toContainText('Timed $4.57/day')
  await button(page, 'Open Timed details · Winter').click()
  const timed = page.getByRole('article', { name: 'Timed' })
  await expect(timed).toContainText('Midday only? Steady costs less.')
  await expect(timed.getByLabel('Charging instructions')).toContainText('3.66 kWh')
  await page.getByRole('radio', { name: 'Balanced' }).press('ArrowLeft')
  await expect(picks).toContainText('Steady $5.13/day')
  await expect(timed).toContainText('$5.23')
  await expect(timed.locator('.track')).toContainText('04:00–06:00')
  await expect(timed.getByLabel('Charging instructions')).not.toContainText('Paid top-up')
})

test('Changing supply separates the stars, current plan, and edits before returning', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await pin(page, 'Base')
  await button(page, 'Shortlist Reward').click()
  await button(page, 'System settings').click()
  await page.getByRole('spinbutton', { name: 'Grid export in kW' }).fill('1')
  await expect(
    page.getByRole('region', { name: 'Plan picks' }).locator('dd').first(),
  ).toContainText('Reward')
  const code = page.getByRole('textbox', { name: 'Postcode' })
  await button(page, 'Change home').click()
  await code.fill('2113')
  await button(page, 'Compare plans').click()
  await page.getByRole('radio', { name: 'Ausgrid' }).check()
  await button(page, 'Compare plans').click()
  await expect(button(page, 'Add my current plan')).toBeVisible()
  await expect(page.getByRole('article')).not.toContainText(/Reward|Base/)
  await button(page, 'Change home').click()
  await code.fill('5000')
  await button(page, 'Compare plans').click()
  await expect(button(page, 'Shortlist · 1')).toBeVisible()
  await expect(page.locator('.reference')).toContainText('Base')
  await expect(
    page.getByRole('region', { name: 'Plan picks' }).locator('dd').first(),
  ).toContainText('Reward')
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})
