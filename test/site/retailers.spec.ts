import { expect } from '@playwright/test'
import { test, button, enter } from './fixture.ts'
import { pin } from '../helpers/households.ts'
import { area, localEdition } from './editions.ts'
import { identity, recurring } from '../fixtures/national.ts'

test('Hide a leading brand, keep the bill as a reference, and restore the exact star offline', async ({
  page,
  site,
}, info) => {
  const best = recurring(area, 'BEST1@EME')
  best.name = 'Best'
  best.supplyAUD = '0.50'
  const other = { ...recurring(area), ...identity(area, 'OTHER1@EME', 'other'), name: 'Next' }
  for (const [path, body] of await localEdition([best, other])) site.catalogue.set(path, body)
  await enter(page, '5000')
  const picks = page.getByRole('region', { name: 'Plan picks' })
  await expect(picks).toContainText('Best')
  await page.context().setOffline(true)
  await button(page, 'Shortlist Best').click()
  await pin(page, 'Best')
  await button(page, 'Best').click()
  await button(page, 'Hide all Example plans').click()
  await expect(button(page, 'Undo')).toBeFocused()
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.locator('.reference')).toContainText('Best')
  await expect(page.getByRole('article')).toContainText('more')
  await button(page, 'Undo').click()
  await expect(button(page, 'Shortlist Best')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Retailers').click()
  const dialog = page.getByRole('dialog', { name: 'Retailers' })
  const search = dialog.getByRole('searchbox', { name: 'Search retailers' })
  await expect(search).toBeFocused()
  const top = (await search.boundingBox())?.y
  await search.fill('missing')
  await expect(dialog).toContainText('No retailers found')
  expect((await search.boundingBox())?.y).toBe(top)
  await search.fill('exam')
  await page.getByRole('checkbox', { name: 'Example (1)' }).uncheck()
  await button(page, 'Done').click()
  await expect(button(page, 'Retailers · 1 hidden')).toBeVisible()
  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 1100, height: 844 })
    const filters = page.getByRole('group', { name: 'Combine filters' })
    const tops = await filters
      .getByRole('button')
      .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().top))
    expect(new Set(tops).size).toBe(1)
    expect((await page.getByRole('searchbox').boundingBox())?.y).toBe(tops[0])
  }
  await button(page, 'Shortlist · 0').click()
  await expect(page.getByRole('article')).toHaveCount(0)
  await button(page, 'Retailers · 1 hidden').click()
  await button(page, 'Show all retailers').click()
  await button(page, 'Done').click()
  await expect(button(page, 'Shortlist · 1')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Shortlist Best')).toHaveAttribute('aria-pressed', 'true')
})

test('A single hidden retailer leaves no offers on any tab until Show all plans', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await expect(button(page, 'Retailers')).toBeVisible()
  await page.context().setOffline(true)
  await button(page, 'Retailers').click()
  await page.getByRole('checkbox', { name: 'Example (8)' }).uncheck()
  await button(page, 'Done').click()
  await expect(page.getByRole('tab')).toHaveText(['Matches 0', 'Restricted 0', 'Unpriced 0'])
  await page.getByRole('searchbox', { name: 'Search all plans' }).fill('Export')
  await expect(page.getByRole('article')).toHaveCount(0)
  await button(page, 'Show all plans').click()
  await expect(page.getByRole('tab')).toHaveText(['Matches 5', 'Restricted 2', 'Unpriced 1'])
  expect(site.requests.some((row) => row.path.includes('Export'))).toBe(false)
})
