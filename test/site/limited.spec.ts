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
  const trigger = button(page, 'Move appliances')
  await trigger.click()
  const plan = page.getByRole('article', { name: 'Move appliances' })
  await expect(plan).toContainText('8 kWh')
  await expect(plan).toContainText('1 kW import limit')
  await expect(plan).toContainText('Move 3 kWh to midday')
  await expect(plan).toContainText('$4.80')
  await expect(plan).not.toContainText('$5.40')
  await grid.fill('0')
  await expect(plan).toContainText('0 kW import limit')
  await expect(plan).not.toContainText(/\$|saving/i)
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
