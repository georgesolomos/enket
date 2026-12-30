import { winter } from './catalogue.ts'
import { test, expect } from './fixture.ts'

test('Entry · require all answers, validate sizes and ignore hidden values', async ({
  home,
  page,
  net,
}) => {
  await home.button('Compare plans').click()
  await expect(page.getByLabel('Postcode')).toBeFocused()
  await page.getByLabel('Postcode').fill('5000')
  await home.answer('solar', true)
  await home.button('Compare plans').click()
  await expect(page.getByRole('radio', { name: 'Yes' }).last()).toBeFocused()
  await home.answer('a battery', true)
  await page.getByLabel('Usable battery (kWh)').fill('-1')
  await home.button('Compare plans').click()
  await expect(page.getByLabel('Usable battery (kWh)')).toBeFocused()
  expect(net.paths).toHaveLength(3)
  await home.answer('a battery', false)
  await home.button('Compare plans').click()
  await expect(home.plan('EXPORT1@EME')).toContainText('$384.45')
  await home.button('Change home').click()
  await home.answer('a battery', true)
  await expect(page.getByLabel('Usable battery (kWh)')).toHaveValue('')
  await page.getByLabel('Usable battery (kWh)').fill('9.5')
  await page.getByLabel('Solar size (kW)').fill('6.6')
  await home.button('Compare plans').click()
  await expect(page.getByText(/6.6 kW solar · 9.5 kWh usable/)).toBeVisible()
})
test('Exact lookup · reject a partial suffix and cancel without losing the pin', async ({
  home,
  page,
}) => {
  await home.visit(false, true)
  await home.pin('FREE1@EME')
  await home.button('Change current plan').click()
  await home.choose('Find by', 'id')
  await page.getByLabel('Plan name or ID').fill('BASE1@EM')
  await expect(page.getByText(/No matching version/)).toBeVisible()
  await page.getByLabel('Plan name or ID').fill('BASE1@EME')
  await expect(home.button('Use BASE1@EME')).toBeVisible()
  await home.button('Cancel').click()
  await expect(page.getByRole('article').first()).toHaveAccessibleName('FREE1@EME')
})
test('Household rates · literal name, missing export credit, then confirmed zero', async ({
  home,
  page,
  net,
}) => {
  await home.visit(true, false)
  await home.button('Add my current plan').click()
  net.offline = true
  await page.getByText('Enter or edit rates').click()
  await page.getByLabel('Reference name').fill('<img src="private-marker">')
  await page.getByLabel('Daily supply ($/day)').fill('1')
  await page.getByLabel('Ordinary imports ($/kWh)').fill('-1')
  await home.button('Use household rates').click()
  await expect(page.locator('#manual-error')).toContainText('positive')
  await page.getByLabel('Ordinary imports ($/kWh)').fill('0.30')
  await home.button('Use household rates').click()
  await expect(page.getByText('Household rates · <img src="private-marker">')).toBeVisible()
  await expect(page.getByText(/Current saving unavailable/)).toContainText('Confirm export credit')
  await home.button('Change current plan').click()
  await page.getByText('Enter or edit rates').click()
  await page.getByLabel('Direct credit ($/kWh)').fill('0')
  await home.button('Use household rates').click()
  await expect(page.getByText(/Summer \$2.72/)).toBeVisible()
  await expect(home.plan('EXPORT1@EME')).toContainText('Save $')
})
test('Sort and shortlist · keep exact choices outside intersecting filters', async ({
  home,
  page,
}) => {
  await home.visit(true, true)
  await home.star('FREE1@EME')
  await home.plan('REWARD1@EME').getByText('Keep version').click()
  await expect(home.button('Release version')).toBeVisible()
  await home.pin('MANAGED1@EME')
  await home.choose('Sort by', 'annual')
  await home.button('Apply filters').click()
  await expect(page.getByRole('article').nth(1)).toHaveAccessibleName('EXPORT1@EME')
  await expect(page.locator('.bars').nth(1)).toContainText('EXPORT1@EME')
  await page.getByLabel('Shortlist only').check()
  await page.getByLabel('No required VPP').check()
  await page.getByRole('checkbox', { name: 'Free hours', exact: true }).check()
  await home.button('Apply filters').click()
  await expect(page.getByText('0 alternatives')).toBeVisible()
  await expect(home.plan('FREE1@EME')).toContainText('Outside filters')
  await expect(home.plan('REWARD1@EME')).toContainText('Release version')
  await home.button('All matches').click()
  await expect(page.getByText('8 alternatives')).toBeVisible()
  await expect(home.plan('FREE1@EME')).toContainText('Remove star')
})
test('An outside current plan stays priced without winning a shortlist', async ({ home, page }) => {
  await home.visit(true, true)
  await home.pin('EXPORT1@EME')
  await home.star('DISCOUNT1@EME')
  await page.getByLabel('Shortlist only').check()
  await home.button('Apply filters').click()
  await expect(page.locator('.lead')).toContainText('DISCOUNT1@EME')
  await expect(page.locator('#status')).toContainText('1 plan matches')
  await expect(home.plan('EXPORT1@EME')).toContainText('Outside filters')
  await expect(home.plan('DISCOUNT1@EME')).toContainText('$371.12')
  await home.button('★ Remove star').click()
  await expect(page.locator('.lead')).toHaveCount(0)
  await expect(page.getByText('0 alternatives')).toBeVisible()
  await home.button('All matches').click()
  await expect(page.locator('.lead')).toContainText('EXPORT1@EME')
})
test('Routine · vetoes survive resets of the proposed share', async ({ page, home }) => {
  await home.visit(true, true)
  await home.button('Edit assumptions').click()
  await home.edit('Spare solar offered (%)', '40')
  await expect(home.plan('DISCOUNT1@EME')).toContainText('8.65 kWh')
  await home.button('Edit assumptions').click()
  await home.choose('Sell stored solar', 'decline')
  await home.choose('Retailer control', 'decline')
  await home.button('Apply changes').click()
  await expect(home.plan('MANAGED1@EME')).toContainText('Declined · retailer control')
  await home.choose('Battery routine', 'maximise-earnings')
  await expect(page.locator('.routine')).toContainText('Offer 0%')
  await expect(page.getByLabel('Spare solar offered (%)')).toBeDisabled()
  await expect(home.plan('MANAGED1@EME')).toContainText('Declined · retailer control')
  await expect(home.plan('EXPORT1@EME')).toContainText('39.72 kWh direct solar')
})
test('Discount · test payment and reward assumptions without changing listed prices', async ({
  home,
  page,
}) => {
  await home.visit(true, true)
  const discount = home.plan('DISCOUNT1@EME')
  await expect(discount).toContainText('$58.24')
  await home.button('Discounts').click()
  await page.getByLabel('Pay on time').uncheck()
  await home.button('Apply changes').click()
  await home.expand('DISCOUNT1@EME')
  await expect(discount).toContainText('payment discount $0.00')
  await expect(discount).toContainText('$0.30/kWh')
  await home.expand('REWARD1@EME')
  await page.getByLabel('Reward frequency (%)').fill('0')
  await home.button('Test reward').click()
  await expect(home.plan('REWARD1@EME')).toContainText('reward $0.00')
  await expect(page.getByLabel('Pay on time')).not.toBeChecked()
})
test('Example · return to a leading-zero postcode and reset both answers', async ({
  home,
  page,
}) => {
  await home.visit(false, false, '0800')
  await home.button('Change home').click()
  await home.button('Try Adelaide example').click()
  await expect(page.getByText(/Adelaide example home/)).toBeVisible()
  await home.button('Back to my home').click()
  await expect(page.getByLabel('Postcode')).toHaveValue('0800')
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(2)
  await home.button('Start over').click()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
})
test('Sizing · resizing cannot silently lower my reserve', async ({ home, page }) => {
  await home.visit(true, true)
  await home.button('Edit assumptions').click()
  await home.edit('Reserve floor (kWh)', '10')
  await expect(page.getByText(/10 kWh reserve/)).toBeVisible()
  await home.button('Change home').click()
  await page.getByLabel('Usable battery (kWh)').fill('9.5')
  await home.button('Compare plans').click()
  await expect(page.getByRole('alert')).toContainText('below your reserve')
  await expect(page.getByRole('article')).toHaveCount(0)
  await home.button('Cancel').click()
  await expect(page.getByText(/10 kWh reserve/)).toBeVisible()
})
test('Winter reversal · a paid timer changes the leading revision and the seasonal bars', async ({
  net,
  page,
  home,
}) => {
  net.files = await winter()
  await home.visit(false, true)
  await home.choose('Sort by', 'winter')
  await home.button('Apply filters').click()
  // 5.2 × 0.95² leaves 3.307 peak kWh unmet. Balanced buys 3.307 / 0.95²
  // at 29.59¢. The simple routine pays 51.11¢ for 3.307 instead.
  await expect(page.locator('.lead')).toContainText('Timed')
  await expect(page.locator('.bars').first()).toContainText('winter · $4.57/day')
  await expect(home.plan('Steady')).toContainText('$5.13/day')
  await home.choose('Battery routine', 'set-and-forget')
  await expect(page.locator('.lead')).toContainText('Steady')
  await expect(page.locator('.bars').first()).toContainText('winter · $5.13/day')
  await expect(home.plan('Timed')).toContainText('$5.23/day')
})
test('Free hours only skips the paid winter timer while keeping Balanced', async ({
  net,
  page,
  home,
}) => {
  net.files = await winter()
  await home.visit(false, true)
  await expect(page.locator('.lead')).toContainText('Timed')
  net.offline = true
  await home.button('Edit assumptions').click()
  await home.choose('Free grid charging', 'only')
  await home.button('Apply changes').click()
  await expect(page.locator('.lead')).toContainText('Steady')
  await expect(home.plan('Timed')).toContainText('$5.23/day')
  await expect(page.getByLabel('Battery routine')).toHaveValue('balanced')
  await expect(page.getByLabel('Free grid charging')).toHaveValue('only')
})
test('A blank reserve scales with the battery and an explicit zero stays zero', async ({
  home,
  page,
}) => {
  await home.visit(false, true)
  await expect(page.getByText(/3.2 kWh reserve/)).toBeVisible()
  await home.button('Change home').click()
  await page.getByLabel('Usable battery (kWh)').fill('13.5')
  await home.button('Compare plans').click()
  await expect(page.getByText(/1.35 kWh reserve/)).toBeVisible()
  await home.button('Edit assumptions').click()
  await home.edit('Reserve floor (kWh)', '0')
  await expect(page.getByText(/0 kWh reserve/)).toBeVisible()
})

test('Usage · keep seasonal adjustments and a genuine zero on an offline round trip', async ({
  home,
  page,
  net,
}) => {
  await home.visit(true, true)
  await home.button('Edit assumptions').click()
  net.offline = true
  const midday = page.getByLabel('Summer midday use (kWh)')
  const night = page.getByLabel('Overnight use (kWh)')
  const summer = page.getByLabel('Summer solar (%)')
  const winter = page.getByLabel('Winter solar (%)')
  await midday.fill('6')
  await night.fill('0')
  await summer.fill('50')
  await winter.fill('125')
  await home.button('Apply changes').click()
  await page.getByText('Solar generation assumptions').click()
  await expect(page.locator('#yield')).toContainText('3.16, 2.9, 2.33, 4.21')
  const saved = await home.save('profile')
  await home.button('Reset example values').click()
  await expect(night).toHaveValue('4')
  await home.load(saved)
  await expect(night).toHaveValue('0')
  await expect(midday).toHaveValue('6')
  await expect(summer).toHaveValue('50')
  await expect(winter).toHaveValue('125')
})
