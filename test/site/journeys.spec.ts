import { test, expect } from './fixture.ts'

test('Battery only · winter house use leaves a smaller refill until I decline charging', async ({
  page,
  home,
  net,
}) => {
  await home.visit(false, true)
  const plan = home.plan('FREE1@EME')
  await expect(plan).toContainText('5.2 kWh')
  await expect(plan).toContainText('18.8 kWh')
  await expect(plan).toContainText('11:00–15:00')
  await expect(plan.getByText('Sell', { exact: true })).toHaveCount(0)
  net.offline = true
  await home.button('Edit assumptions').click()
  await page.getByRole('combobox', { name: 'Grid charging', exact: true }).selectOption('decline')
  await home.button('Apply changes').click()
  await expect(plan).toContainText('0 kWh refill')
  await expect(plan).toContainText('18.8 kWh')
})
test('Solar and battery · keep a managed pin without promising a saving', async ({
  home,
  page,
}) => {
  await home.visit(true, true)
  await expect(page.getByText(/10 kW solar example · 32 kWh usable example/)).toBeVisible()
  await expect(page.locator('.lead')).toBeInViewport()
  await expect(page.locator('.lead')).toContainText('39.04 kWh')
  await expect(page.getByText(/The lead changes with the season/)).toContainText('$124.27')
  await home.star('EXPORT1@EME')
  await home.star('REWARD1@EME')
  await home.button('Add my current plan').click()
  await page.getByLabel('Plan name or ID').fill('mana')
  await home.button('Use MANAGED1@EME').click()
  await page.getByLabel('Shortlist only').check()
  await home.button('Apply filters').click()
  await expect(page.getByRole('article')).toHaveCount(3)
  await expect(page.getByRole('article').first()).toHaveAccessibleName('MANAGED1@EME')
  await expect(home.plan('MANAGED1@EME')).toContainText('retailer control')
  await expect(home.plan('EXPORT1@EME')).toContainText('Saving unavailable')
  await expect(home.plan('REWARD1@EME')).toContainText('7.68 kWh')
  await home.choose('Battery routine', 'maximise-earnings')
  await expect(home.plan('REWARD1@EME')).toContainText('15.36 kWh')
  await home.choose('Battery routine', 'set-and-forget')
  await expect(page.locator('.chart')).toContainText('Scheduled sales are off')
  await home.choose('Controlled load', 'yes')
  await home.button('Apply filters').click()
  await expect(page.locator('.chart')).toContainText('Yearly comparison unavailable')
})
test('Solar only · losing direct exports reverses the saving', async ({ home, page, net }) => {
  await home.visit(true, false)
  await expect(home.plan('BASE1@EME')).toContainText('52.34 kWh direct solar')
  await expect(page.getByRole('combobox', { name: 'Battery routine' })).toHaveCount(0)
  await home.pin('BASE1@EME')
  const alternative = home.plan('EXPORT1@EME')
  await expect(alternative).toContainText('Save $637.82/year')
  net.offline = true
  await home.button('Edit assumptions').click()
  await home.edit('Export limit (kW)', '0')
  await expect(alternative).toContainText('Pay $40.15 more/year')
  await expect(alternative).toContainText('Close')
  await home.expand('EXPORT1@EME')
  await expect(alternative.getByText('Sell', { exact: true }).first()).toBeVisible()
  await expect(alternative.getByText('Charge', { exact: true })).toHaveCount(0)
})
test('Neither · compare supply and purchases without battery actions', async ({ home, page }) => {
  await home.visit(false, false)
  await home.expand('FREE1@EME')
  const free = home.plan('FREE1@EME')
  await expect(free).toContainText('Daily supply · $1')
  await expect(free).toContainText('18.8 kWh house')
  await expect(free).toContainText('4 kWh house')
  await expect(free).toContainText('$0.40/kWh')
  await expect(free.getByText(/^(Charge|Sell)$/)).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: 'Battery routine' })).toHaveCount(0)
  await expect(free).toContainText('$2,007.50')
  await expect(page.getByText(/Save \$/)).toHaveCount(0)
})
