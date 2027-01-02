import { expect } from '@playwright/test'
import { accessible } from '../showcase/fixture.ts'
import { button, enter, test } from './fixture.ts'

test('A bookmarked home opens a fresh comparison and restores editable sizes', async ({
  page,
  site,
}) => {
  const link = site.url + '#postcode=5000&solar=6.65&battery=13.5'
  await page.goto('about:blank')
  const gate = site.holdPointer()
  await page.goto(link)
  await gate.requested
  try {
    await expect(page.getByText('Which electricity plan suits your home?')).toBeHidden()
    await expect(page.getByText('Checking for plans…')).toBeInViewport()
  } finally {
    gate.release()
  }
  await expect(page.getByRole('heading', { name: 'Compare plans' })).toBeFocused()
  await expect(page.locator('.home')).toContainText('6.65 kW solar · 13.5 kWh usable battery')
  await button(page, 'Shortlist Reward').click()
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await button(page, 'Evening boost').click()
  await button(page, 'System settings').click()
  await page.getByRole('spinbutton', { name: 'Grid export in kW' }).fill('1')
  expect(page.url()).toBe(site.url)
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('')
  await page.goto(link)
  await expect(page.getByRole('radio', { name: 'Balanced' })).toBeChecked()
  await expect(button(page, 'Shortlist · 0')).toBeVisible()
  await expect(button(page, 'Evening boost')).toHaveAttribute('aria-pressed', 'false')
  await expect(button(page, 'System settings')).toBeVisible()
  expect(site.requests.filter((r) => r.path === '/v1/latest.json')).toHaveLength(2)
  const history = await page.evaluate(() => window.history.length)
  await button(page, 'Change home').click()
  expect(page.url()).toBe(site.url)
  await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('5000')
  await expect(page.getByRole('spinbutton', { name: 'Solar capacity in kW' })).toHaveValue('6.65')
  const battery = page.getByRole('spinbutton', { name: 'Usable battery capacity in kWh' })
  await expect(battery).toHaveValue('13.5')
  await battery.fill('0')
  await button(page, 'Compare plans').click()
  await expect(battery).toBeFocused()
  expect(page.url()).toBe(site.url)
  await page
    .getByRole('group', { name: 'Do you have a battery?' })
    .getByRole('radio', { name: 'No' })
    .check()
  await button(page, 'Compare plans').click()
  await expect(page.locator('.home')).toContainText('6.65 kW solar · No battery')
  expect(page.url()).toBe(site.url)
  expect(await page.evaluate(() => window.history.length)).toBe(history)
})

test('A shared postcode never chooses a network or confirms town supply', async ({
  page,
  site,
}) => {
  const link = site.url + '#postcode=2113&solar=0&battery=32'
  await page.goto(link)
  const network = page.getByRole('heading', { name: /Which electricity network/ })
  await expect(network).toBeFocused()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  await page.getByRole('radio', { name: 'Ausgrid' }).check()
  await button(page, 'Compare plans').click()
  await expect(page.getByRole('article')).toContainText('Ausgrid')
  expect(page.url()).toBe(site.url)
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('')
  await page.goto(link)
  await expect(network).toBeFocused()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  await page.goto(site.url + '#postcode=6725&solar=0&battery=0')
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await expect(page.getByRole('heading', { name: /town supply/ })).toBeFocused()
  await page.goto(site.url + '#postcode=0800&solar=0&battery=0')
  await expect(page.getByRole('banner')).toContainText('0800 · Power and Water')
  await expect(page.getByRole('main')).toContainText('No solar · No battery')
})

test('Malformed links cannot submit a home, fetch plans, or retain old fields', async ({
  page,
  site,
}) => {
  await page.getByRole('textbox', { name: 'Postcode' }).fill('2113')
  await page.goto(site.url + '#postcode=5000&solar=10&battery=32&bill=untrusted')
  await expect(page.getByRole('alert')).toContainText('link is incomplete or invalid')
  await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('')
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  expect(page.url()).toBe(site.url)
  expect(site.requests.some((r) => r.path.startsWith('/v1/'))).toBe(false)
  await accessible(page)
  await enter(page, '5000')
  await expect(page.locator('.home')).toContainText('10 kW solar')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('A new link replaces a stalled visit and clears private choices even offline', async ({
  page,
  site,
}) => {
  // Firefox serialises intercepted requests to the same URL when the server
  // stalls. Hold the first request before forwarding it to the fixture instead.
  const requested = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  await page.context().route(
    site.url + 'v1/latest.json',
    async (route) => {
      requested.resolve()
      await release.promise
      await route.fallback()
    },
    { times: 1 },
  )
  try {
    await page.goto(site.url + '#postcode=2113&solar=0&battery=0')
    await requested.promise
    await page.goto(site.url + '#postcode=5000&solar=10&battery=32')
    await expect(page.locator('.home')).toContainText('10 kW solar')
  } finally {
    release.resolve()
  }
  await button(page, 'Shortlist Reward').click()
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('Space')
  await page.context().setOffline(true)
  await page.goto(site.url + '#postcode=5000&solar=6.6&battery=10')
  await expect(page.locator('.home')).toContainText('6.6 kW solar · 10 kWh usable battery')
  await expect(page.getByRole('complementary')).toContainText('compare offline')
  await expect(button(page, 'Shortlist · 0')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Balanced' })).toBeChecked()
})
