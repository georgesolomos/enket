import { expect } from '@playwright/test'
import { test, enter, button } from './fixture.ts'
import { area, localEdition, appliances, shift } from './editions.ts'
import { recurring, timer, strategy } from '../fixtures/national.ts'
import { accessible } from '../showcase/fixture.ts'

test('Moving appliances can fit when the usual evening exceeds the limit', async ({
  page,
  site,
}) => {
  const rows = [
    recurring(area),
    appliances(),
    shift(),
    { ...timer(area), name: 'Short offer', effectiveTo: '2027-01-01T00:00:00Z' },
  ]
  for (const [path, body] of await localEdition(rows)) site.catalogue.set(path, body)
  await enter(page, '5000')
  await button(page, 'System settings').click()
  const grid = page.getByRole('spinbutton', { name: /Grid import/ })
  await grid.fill('1')
  await page.getByRole('tab', { name: /^Unpriced/ }).click()
  const trigger = button(page, 'Move appliances')
  await trigger.click()
  const plan = page.getByRole('article', { name: 'Move appliances' })
  await expect(plan).toContainText('8 kWh')
  await expect(plan).toContainText('1 kW import limit')
  await expect(plan).toContainText('Move 3 kWh to midday')
  await expect(plan).toContainText('$4.80')
  await expect(plan).toContainText('Charge 6 kWh from spare solar $3.23')
  await expect(plan).not.toContainText('from the grid')
  await expect(plan).not.toContainText('$5.40')
  await grid.fill('0')
  await expect(plan).toContainText('0 kW import limit')
  // The fixed supply charge is still known, even when no routine fits.
  await expect(plan).toHaveText(/^[^$]*Supply \$1\.00\/day[^$]*$/)
  await expect(plan).not.toContainText(/saving/i)
  await button(page, 'Close details for Move appliances').press('Enter')
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await button(page, 'Short offer').click()
  const dated = page.getByRole('article', { name: 'Short offer' })
  await expect(dated).toContainText('Outside verified dates')
  await expect(dated).not.toContainText(/timer|conditional hours/i)
  await accessible(page)
})

test('Missing units leave only conditional direction, even on a limited page', async ({
  page,
  site,
}) => {
  for (const [path, body] of await localEdition([shift(), strategy(area)]))
    site.catalogue.set(path, body)
  await enter(page, '5000')
  const plan = page.getByRole('article', { name: 'Noon shift' })
  await expect(plan).toContainText('If both rates are per kWh, the midday rate is lower')
  await expect(plan).toContainText('Demand charge unresolved')
  await expect(plan).not.toContainText(/\$|saving|Unknown|timer/i)
  await expect(page.getByRole('article', { name: 'SHIFT', exact: true })).toContainText(
    'missing a price unit',
  )
  await accessible(page)
})

test('An active July timer remains visible after both seasonal examples', async ({
  page,
  site,
}) => {
  const offer = { ...timer(area), effectiveFrom: '2027-07-01T00:00:00Z' }
  for (const [path, body] of await localEdition([offer])) site.catalogue.set(path, body)
  await page.clock.setFixedTime(new Date('2027-07-12T04:00:00Z'))
  await enter(page, '5000', false, true)
  const plan = page.getByRole('article')
  await expect(plan).toContainText('12 July 2027')
  await expect(plan).toContainText('11:00–14:00 conditional')
  await expect(plan.getByText('Outside verified dates', { exact: true })).toHaveCount(2)
  await expect(plan).not.toContainText(/\$|¢/)
})

test('A short offer shows only the current conditional window until expiry', async ({
  page,
  site,
}) => {
  const offer = { ...timer(area), effectiveTo: '2027-01-01T00:00:00Z' }
  for (const [path, body] of await localEdition([offer])) site.catalogue.set(path, body)
  await enter(page, '5000', false, true)
  const plan = page.getByRole('article')
  await expect(plan).toContainText('29 Dec 2026')
  await expect(plan.getByText('11:00–14:00 conditional')).toHaveCount(1)
  await expect(plan.getByText('Outside verified dates', { exact: true })).toHaveCount(2)
})

test('A paid refill can cost more on a flat tariff while shifting appliances still helps on a timed tariff', async ({
  page,
  site,
}) => {
  await enter(page, '6000', false, true)
  const flat = page.getByRole('article', { name: 'One price' })
  const timed = page.getByRole('article', { name: 'Day saver' })
  await expect(flat).toContainText('Usual routine $4.98')
  await expect(flat).toContainText('Move 6 kWh to midday $4.98')
  await expect(flat).toContainText('Charge 6 kWh from the grid $5.14')
  await expect(timed).toContainText('Move 6 kWh to midday $3.50')
  await expect(timed).toContainText('Charge 6 kWh from the grid $3.78')
  await expect(timed).toContainText('5.42 kWh')
  await expect(timed).toContainText('09:00–15:00')
  await expect(timed).toContainText('Check battery access')
  await expect(timed).not.toContainText(/spare solar|saving/i)
  await page.context().setOffline(true)
  await button(page, 'Shortlist Day saver').press('Enter')
  await expect(button(page, 'Shortlist Day saver')).toHaveAttribute('aria-pressed', 'true')
  await accessible(page)
  expect(page.url()).toBe(site.url + '#postcode=6000&solar=0&battery=32')
})

test('Town supply distinguishes otherwise wasted solar from a paid refill', async ({
  page,
  site,
}) => {
  await enter(page, '6725')
  await page.getByRole('checkbox').check()
  await button(page, 'Compare plans').press('Enter')
  const plan = page.getByRole('article')
  await expect(plan).toContainText('Town supply only')
  await expect(plan).toContainText('Charge 6 kWh from spare solar $3.52')
  await expect(plan).toContainText('otherwise go unused')
  await expect(plan).toContainText('lost export credit')
  await expect(plan).toContainText('Yearly estimate unavailable')
  await expect(plan).not.toContainText(/saving|refund/i)
  expect(page.url()).toBe(site.url + '#postcode=6725&solar=10&battery=32')
})

test('Without storage the example stops at appliance use', async ({ page, site }) => {
  await enter(page, '0800', true, false)
  await expect(page.getByRole('article', { name: 'Day saver' })).toContainText(
    'Move 6 kWh to midday $4.20',
  )
  await expect(page.getByRole('main')).not.toContainText(/refill|Charge 6 kWh|5.42 kWh/)
  expect(page.url()).toBe(site.url + '#postcode=0800&solar=10&battery=0')
})

test('A battery restriction prevents even a partial day from suggesting a change', async ({
  page,
  site,
}) => {
  const row = appliances()
  row.requires = ['battery']
  for (const [path, body] of await localEdition([row])) site.catalogue.set(path, body)
  await enter(page, '5000', true, false)
  const plan = page.getByRole('article')
  await expect(plan).toContainText('Daily comparison unavailable')
  await expect(plan).toContainText('Requires a battery.')
  await expect(plan).not.toContainText(/\$|Move 6 kWh|Charge 6 kWh/)
})
