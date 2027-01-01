import { expect } from '@playwright/test'
import { identity, recurring } from '../fixtures/national.ts'
import { area, localEdition } from './editions.ts'
import { test, enter, button } from './fixture.ts'
import { accessible } from '../showcase/fixture.ts'

test('Submitting a home gives visible feedback and can be cancelled without losing the draft', async ({
  site,
  page,
}) => {
  const hold = site.holdPointer()
  try {
    await enter(page, '5000')
    await hold.requested
    await expect(page.getByRole('status')).toHaveText('Checking for plans…')
    await expect(page.getByRole('status')).toBeInViewport()
    await expect(page.locator('.spinner')).toBeVisible()
    await button(page, 'Change home').click()
    await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('5000')
    await expect(button(page, 'Compare plans')).toBeEnabled()
  } finally {
    hold.release()
  }
})

test('Suggestions keep exact picks and make other plans searchable and easy to shortlist offline', async ({
  site,
  page,
}) => {
  const plans: ReturnType<typeof recurring>[] = Array.from({ length: 16 }, (_, i) => {
    const id = 'OFFER' + i + '@EME'
    return {
      ...recurring(area, id),
      ...identity(area, id, 'seller-' + i),
      name: 'Offer ' + i,
      supplyAUD: String(i + 1),
    }
  })
  plans[15]!.enrolment = 'closed'
  for (const [path, raw] of await localEdition(plans)) site.catalogue.set(path, raw)
  await enter(page, area.postcode)
  const list = page.locator('article[data-plan]')
  await expect(list).toHaveCount(12)
  await expect(list.first()).toContainText('Offer 0')
  await expect(page.getByRole('region', { name: 'Cost by season' }).locator('li')).toHaveCount(12)
  await accessible(page)
  await page.context().setOffline(true)
  await button(page, 'All matches · 16').click()
  await expect(list).toHaveCount(16)
  const search = page.getByRole('searchbox', { name: 'Search matching plans' })
  await search.fill('offer15@eme')
  await expect(list).toHaveCount(1)
  await expect(list).toContainText('Offer 15')
  await search.fill('seller14')
  await button(page, 'Shortlist Offer 14').click()
  await button(page, 'Suggested · 12').click()
  await expect(list).toHaveCount(12)
  await button(page, 'Shortlist · 1').click()
  await expect(list).toHaveCount(1)
  await expect(list).toContainText('Offer 14')
})
