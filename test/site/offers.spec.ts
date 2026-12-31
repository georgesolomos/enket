import { expect } from '@playwright/test'
import { test, enter, button } from './fixture.ts'

test('The disputed winter opening offers room without a price, timer, or saving', async ({
  page,
  site,
}) => {
  await enter(page, '3062', false, true)
  await page.getByRole('radio', { name: /AusNet/ }).check()
  await button(page, 'Compare plans').click()
  const plan = page.getByRole('article')
  await expect(plan).toContainText('11:00–14:00 listed')
  await expect(plan).toContainText('13.3 kWh physical room only')
  await expect(plan).toContainText('Price disputed')
  await expect(plan).not.toContainText(/\$|¢|11:00–14:00 conditional/)
  await expect(page.getByLabel('Charging instructions')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Plan picks' })).toHaveCount(0)
  expect(page.url()).toBe(site.url + '#postcode=3062&solar=0&battery=32')
})

test('The offer and its condition follow the exact version, with restrictions still visible', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  const reward = page.getByRole('article', { name: 'Reward', exact: true })
  await button(page, 'Reward').click()
  await expect(reward.getByLabel('Plan features')).toContainText('Stored solar · 15¢/kWh')
  await expect(reward).toContainText('First 2 kWh daily at 18:00–21:00, then 5¢')
  await expect(reward).toContainText('Optional')
  await button(page, 'Plan info').click()
  await expect(reward).toContainText('REWARD1@EME')
  await expect(page.getByRole('article', { name: 'Managed' })).toContainText('remote control')
  await expect(page.getByRole('article', { name: 'Closed' })).toContainText(
    'Closed to new customers',
  )
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

test('Base needs an extra paid timer only when winter solar falls away', async ({ page, site }) => {
  await enter(page, '5000')
  await button(page, 'Base').click()
  await button(page, 'Calculations').click()
  const estimates = page.getByLabel('Yearly estimates', { exact: true })
  await expect(estimates).toHaveCount(0)
  await expect(
    page.getByText('We use the listed rates for the whole year. Prices can change.'),
  ).toBeVisible()
  await button(page, 'Household settings').click()
  await page.getByRole('slider', { name: 'Winter solar' }).fill('0')
  await expect(estimates.getByRole('definition')).toHaveText(['$420.92 cost', '$539.68 cost'])
  await expect(estimates.getByRole('term')).toHaveText([
    'Balanced · selected · Paid top-up timer',
    'Set and forget · No paid top-ups',
  ])
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(estimates.getByRole('term')).toHaveText([
    'Set and forget · selected · No paid top-ups',
    'Balanced · Paid top-up timer',
  ])
  expect(page.url()).toContain(site.url)
})
