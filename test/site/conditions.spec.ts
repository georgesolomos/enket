import { expect } from '@playwright/test'
import { test, enter, button } from './fixture.ts'
import { appliances, localEdition, scheduled, area } from './editions.ts'
import { recurring } from '../fixtures/national.ts'
import { accessible } from '../showcase/fixture.ts'

test('The exact source distinguishes two offers with the same name', async ({ page, site }) => {
  const rows = ['FIRST', 'SECOND'].map((id) => ({
    ...recurring(area, id + '1@EME'),
    name: 'Shared name',
  }))
  for (const [path, body] of await localEdition(rows)) site.catalogue.set(path, body)
  await enter(page, '5000')
  await page.getByText('Catalogue details').click()
  const sources = page.getByRole('complementary', { name: 'Plan catalogue' }).locator('dt')
  await expect(sources).toHaveCount(2)
  for (const id of ['FIRST1@EME', 'SECOND1@EME'])
    await expect(sources.filter({ hasText: id })).toContainText(
      'example · Shared name · ' + id + ' · 1 Dec 2026',
    )
  await page.context().setOffline(true)
  const first = 'example · Shared name · FIRST1@EME · 1 Dec 2026'
  const second = 'example · Shared name · SECOND1@EME · 1 Dec 2026'
  await button(page, 'Shortlist ' + second).press('Space')
  await button(page, 'Shortlist ' + first).press('Space')
  await button(page, 'Shortlist · 2').click()
  await button(page, 'Compare shortlisted plans').click()
  await button(page, second + ' details').press('Enter')
  await expect(button(page, second)).toBeFocused()
  await expect(button(page, first)).toHaveAttribute('aria-expanded', 'false')
  await expect(button(page, second)).toHaveAttribute('aria-expanded', 'true')
  await accessible(page)
})

test('A supported schedule does not need an empty home section', async ({ page, site }) => {
  for (const [path, body] of await localEdition([scheduled('uncapped')]))
    site.catalogue.set(path, body)
  await enter(page, '5000')
  await button(page, 'Open hours').click()
  await expect(page.getByLabel('Plan features')).toContainText('No cap')
  await expect(page.getByRole('heading', { name: 'For this home' })).toHaveCount(0)
  await expect(page.getByLabel('For this home')).toHaveCount(0)
})

test('Payment conditions omit zero discounts without relaxing on-time payment', async ({
  page,
  site,
}) => {
  const rows = [
    { ...recurring(area, 'PAY1@EME'), name: 'Pay now', payment: { onTime: 5, debit: 0 } },
    { ...recurring(area, 'DEBIT1@EME'), name: 'Debit', payment: { onTime: 0, debit: 4 } },
  ]
  for (const [path, body] of await localEdition(rows)) site.catalogue.set(path, body)
  await enter(page, '5000')
  for (const [name, message] of [
    ['Pay now', '5% off purchases and supply for paying on time'],
    ['Debit', '4% off purchases and supply with direct debit when paid on time'],
  ] as const) {
    await button(page, name).click()
    const plan = page.getByRole('region', { name: 'Details for ' + name })
    await expect(plan).toContainText(message)
    await expect(plan).not.toContainText(/\b0%/)
    await button(page, 'Close details for ' + name).click()
  }
})

test('Equipment restrictions and unknown checks remain distinct from a refusal', async ({
  page,
  site,
}) => {
  const row = recurring(area)
  row.requires = ['no-solar', 'grid-charging', 'stored-sales']
  row.checks = ['meter', 'network-tariff', 'Check the three-phase service']
  for (const [path, body] of await localEdition([row])) site.catalogue.set(path, body)
  await enter(page, '5000')
  await button(page, 'BUY').click()
  const plan = page.getByRole('article')
  await expect(plan).toContainText('Requires a home without solar')
  await expect(page.getByLabel('Plan features')).toContainText(
    'a home without solar, grid charging, and stored energy sales',
  )
  await expect(page.getByLabel('Plan features')).toContainText('Check the three-phase service')
  await button(page, 'Plan info').click()
  await expect(page.getByLabel('Plan information')).not.toContainText(
    'Check the three-phase service',
  )
  await expect(plan).not.toContainText('You declined')
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(plan).toContainText('You declined stored energy sales')
  await expect(plan).not.toContainText(/no-solar|grid-charging|stored-sales/)
})

test('A limited routine keeps its supply conditions beside the example', async ({ page, site }) => {
  const row = appliances()
  row.checks = ['network-tariff', 'smart-meter', 'upgrade-fees']
  for (const [path, body] of await localEdition([row])) site.catalogue.set(path, body)
  await enter(page, '5000')
  await expect(page.getByRole('article')).toContainText(
    'network tariff · smart meter · upgrade fees',
  )
})
