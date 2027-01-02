import { expect } from '@playwright/test'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { dates, network, mixed, coast, recurring, strategy } from '../fixtures/national.ts'
import { edition } from '../helpers/edition.ts'
import { test, button, enter } from './fixture.ts'

test('Unreviewed names remain searchable to the final listing offline without suggesting a switch', async ({
  site,
  page,
}) => {
  const p = mixed([])
  p.listings = [
    {
      postcodes: [coast.postcode],
      offers: Array.from({ length: 26 }, (_, i) => ({
        name: 'Same name',
        endpoint: 'test',
        planId: 'OTHER-' + i + '@ABC',
        offerType: 'MARKET',
        lastUpdated: dates.generatedAt,
        observedAt: dates.generatedAt,
        sha256: 'a'.repeat(64),
        effectiveFrom: dates.generatedAt,
        effectiveTo: null,
        controlledLoad: i === 25,
      })),
    },
  ]
  const release = await buildRegionalRelease({
    ...dates,
    locations: [{ postcode: coast.postcode, networks: [coast.distributor] }],
    networks: [network(p)],
  })
  for (const [path, raw] of edition(release)) site.catalogue.set(path, raw)
  await enter(page, coast.postcode)
  const region = page.getByRole('region', { name: 'Unpriced listings' })
  await expect(region).toContainText('No reviewed terms')
  const title = page.getByRole('heading', { name: 'Check unpriced plans' })
  await expect(title).toBeFocused()
  await expect(title).toBeInViewport()
  await page.keyboard.press('Tab')
  await expect(page.getByText('Catalogue details')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'How Enket works' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('link', { name: 'How Enket works' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(region.locator('summary')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(region.getByRole('searchbox')).toBeFocused()
  await expect(page.getByRole('article')).toHaveCount(0)
  await expect(region.getByRole('listitem')).toHaveCount(25)
  await page.context().setOffline(true)
  await page.keyboard.press('Tab')
  await expect(button(page, 'Next')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(button(page, 'Previous')).toBeFocused()
  await expect(region.getByRole('listitem')).toContainText('OTHER-25@ABC')
  await expect(region.getByRole('listitem')).toContainText('Controlled load listed')
  await expect(button(page, 'Next')).toBeDisabled()
  await page.keyboard.press('Enter')
  await expect(button(page, 'Next')).toBeFocused()
  await region.getByRole('searchbox').fill('other-12@abc')
  await expect(region.getByRole('listitem')).toContainText('OTHER-12@ABC')
  await region.getByRole('searchbox').fill('')
  await expect(region.getByRole('status')).toContainText('1–25 of 26')
})

for (const [layout, row] of [
  ['annual', recurring()],
  ['limited', strategy()],
] as const) {
  test('Other tariffs stay visible offline with ' + layout + ' results', async ({ site, page }) => {
    const p = mixed([row])
    const warning = 'Ask about a separate prepayment tariff.'
    p.sites[0]!.gaps = [warning]
    const release = await buildRegionalRelease({
      ...dates,
      locations: [{ postcode: coast.postcode, networks: [coast.distributor] }],
      networks: [network(p)],
    })
    for (const [path, raw] of edition(release)) site.catalogue.set(path, raw)
    await enter(page, coast.postcode, false, false)
    const notes = page.getByRole('complementary', { name: 'Other tariffs' })
    await expect(notes).toBeVisible()
    await expect(notes.getByRole('listitem')).toHaveText(warning)
    await page.context().setOffline(true)
    await expect(page.getByRole('article')).toHaveCount(1)
    if (layout === 'annual') {
      await button(page, 'Shortlist BUY').click()
      await button(page, 'Shortlist · 1').click()
      await expect(notes).toContainText(warning)
    }
  })
}
