import { test, expect } from './fixture.ts'
import { australianEdition } from '../fixtures/australia.ts'
test('Shared network · distinguish price dispute, no file and no coverage', async ({
  page,
  home,
}) => {
  await home.visit(false, true, '3062')
  await home.button('AusNet Services (electricity)').click()
  await home.expand('TIMER')
  const timer = home.plan('TIMER')
  await expect(timer).toContainText('13.3 kWh useful input')
  await expect(timer).toContainText('Price disputed')
  await expect(timer).toContainText('Listing unit missing')
  await home.button('Change network').click()
  await home.button('Jemena').click()
  await expect(page.getByText('No reviewed plans active here.')).toBeVisible()
  await home.button('Change home').click()
  await home.visit(false, true, '9999')
  await expect(page.getByRole('heading', { name: 'Postcode outside coverage' })).toBeVisible()
})
test('Town supply needs confirmation, with local daily options only', async ({ home, page }) => {
  await home.visit(false, false, '6725')
  await home.button('Horizon Power · Town supply only').click()
  await home.expand('One price')
  await expect(home.plan('One price')).toContainText('Unchanged $4.98')
  await expect(page.locator('.chart')).toContainText('Yearly comparison unavailable')
})
test('Move · withhold the old pin and recover it on return', async ({ home, page }) => {
  await home.visit(true, false)
  await home.pin('BASE1@EME')
  await home.button('Change home').click()
  await home.visit(false, false, '0800')
  await expect(page.getByText(/Exact revision unavailable/)).toBeVisible()
  await home.expand('Day saver')
  await expect(home.plan('Day saver')).toContainText('move appliances $4.20')
  await home.button('Change home').click()
  await expect(page.getByLabel('Postcode')).toHaveValue('0800')
  await home.visit(true, false)
  await expect(home.plan('EXPORT1@EME')).toContainText('Save $586.09')
})
test('Withdrawal · remove a saved version without substituting a sibling', async ({
  home,
  page,
  net,
}) => {
  await home.visit(false, false, '6000')
  await home.star('Day saver')
  await home.pin('Day saver')
  const { snapshot } = JSON.parse(net.files.get('/v1/latest.json')!)
  net.files = await australianEdition(snapshot)
  await home.button('Refresh catalogue').click()
  await expect(page.getByText(/Current saving unavailable · withdrawn/)).toBeVisible()
  await expect(home.plan('Day saver')).toHaveCount(0)
  await expect(home.button('Forget version')).toBeVisible()
})
test('Clock · prevent premature prices and expose stale reviews on edits', async ({
  home,
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-27T00:00:00Z'))
  await home.visit(false, true, '6000')
  await expect(page.getByText('Check the device clock')).toBeVisible()
  await page.clock.setFixedTime(new Date('2027-02-01T00:00:00Z'))
  await home.button('Refresh catalogue').click()
  await expect(page.getByText(/Stale catalogue/)).toBeVisible()
  await expect(home.plan('Day saver')).toContainText('Review needs renewal')
})
test('An optional import limit constrains charging until cleared offline', async ({
  page,
  net,
  home,
}) => {
  await home.visit(false, true, '3062')
  await home.button('AusNet Services (electricity)').click()
  await home.expand('TIMER')
  const plan = home.plan('TIMER')
  const label = 'Import limit (kW)'
  await expect(plan).toContainText('13.3 kWh useful input')
  net.offline = true
  await home.button('Edit assumptions').click()
  await expect(page.getByLabel(label)).toHaveValue('')
  await home.edit(label, '6')
  await expect(plan).toContainText('3.9 kWh useful input')
  await home.button('Edit assumptions').click()
  await home.edit(label, '')
  await expect(plan).toContainText('13.3 kWh useful input')
})
