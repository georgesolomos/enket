import { expect } from '@playwright/test'
import { test, enter, button } from './fixture.ts'
import { localEdition, scheduled } from './editions.ts'
import { accessible } from '../showcase/fixture.ts'

test('A winter purchase needs a confirmed allowance and the direct credit depends on the hour', async ({
  page,
  site,
}) => {
  const open = scheduled('uncapped')
  open.expiresAt = '2027-02-01T00:00:00Z'
  for (const [path, body] of await localEdition([scheduled(null), open]))
    site.catalogue.set(path, body)
  await enter(page, '5000')
  await button(page, 'Household settings').click()
  await page.getByRole('slider', { name: 'Winter solar' }).fill('25')
  await expect(page.getByRole('region', { name: 'Plan picks' })).toContainText('at listed rates')
  for (const [name, term] of [
    ['Open hours', 'No cap'],
    ['Check hours', 'Allowance unknown'],
  ] as const) {
    const row = page.getByRole('article', { name })
    await expect(row.locator('.band.free')).toHaveAttribute('title', new RegExp(term))
    await expect(row.locator('.track').first()).toMatchAriaSnapshot(
      '- text: /11:00–15:00.*' + term + '/',
    )
    await button(page, name).click()
    await button(page, 'Plan info').click()
    await expect(row.getByRole('region', { name: 'Details for ' + name })).toContainText(
      '11:00–15:00 · 0¢/kWh · ' + term,
    )
    await button(page, 'Close details for ' + name).click()
    await button(page, 'Shortlist ' + name).click()
  }
  await button(page, 'Shortlist · 2').click()
  await button(page, 'Compare shortlisted plans').click()
  const cells = (name: RegExp) => page.getByRole('row', { name }).getByRole('cell')
  await expect(cells(/^Daily allowance/)).toHaveText(['No cap', 'Unknown'])
  await expect(cells(/^Direct solar/)).toHaveText([
    /4¢.*09:00–15:00 · 12¢.*4¢/,
    /4¢.*09:00–15:00 · 12¢.*4¢/,
  ])
  await expect(page.getByRole('rowheader', { name: /One year at listed rates/ })).toBeVisible()
  await expect(cells(/^Yearly estimate/)).toHaveText([
    /\$/,
    /Unavailable.*Shared allowance unknown/,
  ])
  await page.context().setOffline(true)
  await page.clock.setFixedTime(new Date(open.expiresAt))
  await page.getByRole('slider', { name: 'Winter solar' }).fill('30')
  await expect(page.getByRole('complementary', { name: 'Plan catalogue' })).toContainText(
    '35 days old',
  )
  await expect(cells(/^Yearly estimate/)).toHaveText([
    /\$/,
    /Unavailable.*Shared allowance unknown/,
  ])
  await expect(page.getByRole('main')).not.toContainText(/renewal|Review due|due for review/)
  await accessible(page)
})
