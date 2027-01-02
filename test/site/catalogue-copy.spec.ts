import { expect } from '@playwright/test'
import { test, button, enter } from './fixture.ts'
import { accessible } from '../showcase/fixture.ts'

// Render the release wording in an isolated browser with the same fictional files.
// Neither the built HTML nor the running preview gains a catalogue switch.
for (const [marker, label] of [
  ['beta', 'Enket beta · Electricity offers'],
  ['private', 'Real plans for local use'],
  ['unexpected', 'Fictional example'],
  ['', 'Fictional example'],
] as const) {
  test(
    'Catalogue wording through recovery, estimates, and gaps · ' + (marker || 'default'),
    async ({ page, site }) => {
      if (marker) {
        await page.route(site.url, async (route) => {
          const response = await route.fetch()
          const html = await response.text()
          await route.fulfill({
            response,
            body: html.replace('<html ', '<html data-catalogue="' + marker + '" '),
          })
        })
        await page.reload()
      }
      const main = page.getByRole('main')
      const notice = page.locator('.entry > .privacy')
      if (marker === 'private' || marker === 'beta') {
        await expect(notice).toContainText(label)
        await expect(notice).toContainText('Estimates can change')
      } else await expect(notice).toContainText('Fictional plans only')

      const latest = '/v1/latest.json'
      const pointer = site.catalogue.get(latest)!
      site.catalogue.delete(latest)
      await enter(page, '5000')
      await expect(main).toContainText('We couldn’t load the plans')
      await expect(main).toContainText(label)
      site.catalogue.set(latest, pointer)
      await button(page, 'Try again').click()
      await expect(page.getByRole('complementary', { name: 'Plan catalogue' })).toContainText(label)
      await expect(page.locator('.footer')).toContainText(label)
      const availability = page.getByText(
        'Plan availability depends on your address, meter, and network tariff.',
      )
      await expect(availability).toHaveCount(1)
      await expect(availability).toBeVisible()
      await expect(main).not.toContainText(/Check eligibility|Eligibility unconfirmed/)
      await expect(page.locator('.footer')).toContainText('Actual prices can change')
      const prefix = marker === 'private' || marker === 'beta' ? 'Example · ' : ''
      for (const name of ['Reward', 'Export'])
        await button(page, 'Shortlist ' + prefix + name).click()
      await button(page, 'Shortlist · 2').click()
      await button(page, 'Compare shortlisted plans').click()
      await expect(page.getByRole('table')).toContainText('One year at listed rates')
      await expect(main).toContainText(label + ' · Rates can change.')
      await expect(availability).toHaveCount(1)
      await expect(page.getByRole('table')).not.toContainText(
        /Confirm your solar credit|Check your meter/,
      )
      if (marker === 'beta') {
        await expect(main).not.toContainText(/Fictional|Real plans for local use|Synthetic/)
        await accessible(page)
      }
      await button(page, 'Change home').click()
      await enter(page, '6000')
      await expect(main).toContainText('One example day only')
      await expect(main).toContainText(label)
      await expect(availability).toHaveCount(1)
      await button(page, 'Change home').click()
      await enter(page, '0872')
      await expect(main).toContainText('Enket doesn’t cover this postcode')
      await expect(main).toContainText(label)
      await expect(main).toContainText('Retailers may still offer plans')
    },
  )
}

test('Reloading the same address picks up the new page and its plan files together', async ({
  page,
  site,
}) => {
  const address = page.url()
  const pageFiles = new Map([
    ['/', Buffer.from('<html lang="en-AU"><body>New page</body></html>')],
    ['/how-enket-works.html', Buffer.from('<html lang="en-AU"><body>New guide</body></html>')],
  ])
  const path = '/v1/latest.json'
  const files = new Map([[path, '{"example":"next"}']])
  site.replace(pageFiles, files)
  await page.reload()
  expect(page.url()).toBe(address)
  await expect(page.locator('html')).toHaveAttribute('data-catalogue', 'private')
  await expect(page.locator('body')).toHaveText('New page')
  await page.goto(site.url + 'how-enket-works.html')
  await expect(page.locator('html')).toHaveAttribute('data-catalogue', 'private')
  await expect(page.locator('body')).toHaveText('New guide')
  await page.goto(address)
  expect(() => site.replace(new Map([['/', Buffer.from('Damaged')]]), new Map())).toThrow(/label/)
  expect(() => site.replace(pageFiles)).toThrow(/Missing real plans/)
  expect(await page.evaluate(async (url) => (await fetch(url)).text(), path)).toBe(files.get(path))
})

test('Only opening the external link shares the postcode and offer ID', async ({ page, site }) => {
  const link = page.getByRole('link', { name: 'View on Energy Made Easy' })
  await enter(page, '5000')
  await button(page, 'Reward').click()
  await expect(link).toHaveCount(0)
  await page.route(site.url, async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replace('<html ', '<html data-catalogue="private" '),
    })
  })
  await page.reload()
  await button(page, 'Example · Reward').click()
  const url = 'https://www.energymadeeasy.gov.au/plan?id=REWARD1&postcode=5000'
  await expect(link).toHaveAttribute('href', url)
  await expect(link).toBeVisible()
  await expect(page.getByRole('article', { name: 'Example · Reward' })).not.toContainText(
    'Opens in a new tab',
  )
  await accessible(page)
  await page.context().route(url, async (route) => {
    expect(route.request().headers()['referer']).toBeUndefined()
    await route.fulfill({ contentType: 'text/html', body: 'Plan page' })
  })
  const opened = page.waitForEvent('popup')
  await link.click()
  const external = await opened
  await expect(external).toHaveURL(url)
  await external.close()
  await expect(button(page, 'Example · Reward')).toHaveAttribute('aria-expanded', 'true')

  for (const name of ['Reward', 'Export']) await button(page, 'Shortlist Example · ' + name).click()
  await button(page, 'Shortlist · 2').click()
  await button(page, 'Compare shortlisted plans').click()
  const table = page.getByRole('table', { name: 'Shortlisted plans' })
  const links = table.getByRole('link', { name: 'View on Energy Made Easy' })
  await expect(links).toHaveCount(2)
  await expect(links.first()).toHaveAttribute('href', url.replace('REWARD1', 'EXPORT1'))
  await expect(links.last()).toHaveAttribute('href', url)
  await expect(table).not.toContainText('Opens in a new tab')
  const popup = page.waitForEvent('popup')
  await links.last().click()
  const offer = await popup
  await expect(offer).toHaveURL(url)
  await offer.close()
  await expect(table).toBeVisible()
})
