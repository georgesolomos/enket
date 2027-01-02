import { expect } from '@playwright/test'
import { identity, recurring } from '../fixtures/national.ts'
import { area, localEdition } from './editions.ts'
import { test, enter, button } from './fixture.ts'
import { accessible } from '../showcase/fixture.ts'

test('Change home appears on results after the loading screen', async ({ site, page }) => {
  const hold = site.holdPointer()
  try {
    await enter(page, '5000')
    await hold.requested
    await expect(page.getByRole('status')).toHaveText('Checking for plans…')
    await expect(page.getByRole('status')).toBeInViewport()
    await expect(page.locator('.spinner')).toBeVisible()
    await expect(button(page, 'Change home')).toHaveCount(0)
  } finally {
    hold.release()
  }
  await button(page, 'Change home').click()
  await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('5000')
  await expect(button(page, 'Compare plans')).toBeEnabled()
})

test('Browse ten at a time, return to the start, and search the whole list offline', async ({
  site,
  page,
}) => {
  const plans: ReturnType<typeof recurring>[] = Array.from({ length: 26 }, (_, i) => {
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
  const chart = page.getByRole('region', { name: 'Cost by season' })
  await expect(list).toHaveCount(10)
  await expect(list.first()).toContainText('Offer 0')
  await expect(chart.locator('li')).toHaveCount(10)
  await accessible(page)
  await page.context().setOffline(true)
  await button(page, 'Show 10 more').click()
  await expect(list).toHaveCount(20)
  await button(page, 'Show 5 more').click()
  await expect(list).toHaveCount(25)
  await button(page, 'Back to 10').click()
  await expect(list).toHaveCount(10)
  await expect(list.first().locator('button.name')).toBeFocused()
  await button(page, 'Show 10 more seasonal costs').click()
  await expect(chart.locator('li')).toHaveCount(20)
  await button(page, 'Back to 10 seasonal costs').click()
  await expect(chart.locator('li')).toHaveCount(10)
  const search = page.getByRole('searchbox', { name: 'Search all plans' })
  await page.getByRole('button', { name: /^Total cost/ }).click()
  await expect(list.first()).toContainText('Offer 25')
  await page.getByRole('tab', { name: 'Restricted 1' }).click()
  await button(page, 'Open Offer 0 details · Annual').click()
  await expect(page.getByRole('tab', { name: 'Matches 25' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(button(page, 'Offer 0')).toBeFocused()
  await expect(list).toHaveCount(25)
  await button(page, 'Back to 10').click()
  await search.fill('offer15@eme')
  await page.getByRole('tab', { name: 'Restricted 1' }).click()
  await expect(list).toHaveCount(1)
  await expect(list).toContainText('Offer 15')
  await search.fill('seller14')
  await page.getByRole('tab', { name: 'Matches 1' }).click()
  await button(page, 'Shortlist Offer 14').click()
  await search.fill('')
  await expect(list).toHaveCount(10)
  await button(page, 'Shortlist · 1').click()
  await expect(list).toHaveCount(1)
  await expect(list).toContainText('Offer 14')
})
