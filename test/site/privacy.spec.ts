import { expect } from '@playwright/test'
import { test, enter, button } from './fixture.ts'

test('Home details stay out of the address and requests', async ({ page, site, context }) => {
  const marker = '<img src="private-marker">'
  const events: string[] = []
  page.on('console', (msg) => events.push(msg.text()))
  page.on('pageerror', (error) => events.push(error.message))
  const unexpected: string[] = []
  context.on('request', (request) => {
    const url = new URL(request.url())
    if (
      !request.url().startsWith(site.url) ||
      url.search ||
      url.hash ||
      request.postData() !== null ||
      request.method() !== 'GET'
    )
      unexpected.push(request.resourceType())
  })
  page.on('websocket', () => unexpected.push('websocket'))
  page.on('framenavigated', (frame) => {
    if (frame.url() !== site.url) unexpected.push('navigation')
  })
  await expect(page.getByRole('banner')).toContainText('Your details are never sent to us')
  await expect(page.getByText('Enket compares plans entirely on your device.')).toBeVisible()
  await expect(
    page.getByText(
      'Your postcode, equipment details, and electricity usage are never sent to our servers.',
    ),
  ).toBeVisible()
  await expect(
    page.getByText('The server can see which regional plan file you download.'),
  ).toBeVisible()
  await expect(button(page, 'Compare plans')).toHaveAccessibleDescription(
    'No bill or account needed',
  )
  await enter(page, '5000')
  await page.getByRole('combobox', { name: 'Usage rates' }).selectOption('timed')
  await expect(page.getByRole('article')).toHaveCount(5)
  await button(page, 'No controlled load').click()
  const load = page.getByRole('group', { name: 'Controlled load' })
  await load.getByRole('radio', { name: 'Yes' }).check()
  await expect(page.getByRole('region', { name: 'Plan picks' })).toHaveCount(0)
  await load.getByRole('radio', { name: 'No' }).check()
  await button(page, 'Household settings').click()
  await button(page, 'Add my current plan').click()
  await button(page, 'Enter or edit rates').click()
  await page.getByRole('textbox', { name: 'Plan name' }).fill(marker)
  await page.getByRole('textbox', { name: 'Daily supply' }).fill('1.23456')
  await page.getByRole('textbox', { name: 'Ordinary rate' }).fill('38.789')
  await page.getByRole('textbox', { name: 'Solar feed-in' }).fill('0')
  await button(page, 'Use household rates').click()
  await expect(page.getByRole('region', { name: 'Plan picks' })).toContainText(
    'your household rates',
  )
  await expect(page.locator('.reference')).toContainText(marker)
  await expect(page.locator('img[src="private-marker"]')).toHaveCount(0)
  await button(page, 'Shortlist Reward').click()
  await button(page, 'Adjust preferences').click()
  await page.getByRole('radio', { name: 'Never' }).check()
  await expect(page.locator('.example')).toHaveAttribute('aria-busy', 'false')
  const files = site.requests.filter((r) => r.path.startsWith('/v1/'))
  expect(files).toHaveLength(3)
  expect(files[0]?.path).toBe('/v1/latest.json')
  for (const { path, method, cookie, referer } of files) {
    expect(site.catalogue.has(path)).toBe(true)
    expect(method).toBe('GET')
    expect(cookie).toBeUndefined()
    expect(referer).toBeUndefined()
  }
  for (const { path } of site.requests)
    if (!site.catalogue.has(path)) expect(path).toMatch(/^(\/|\/assets\/[\w-]+\.(js|css|woff2))$/)
  expect(unexpected).toEqual([])
  expect(events).toEqual([])
  expect(page.url()).toBe(site.url)
  const state = await context.storageState({ indexedDB: true })
  expect(state.cookies).toEqual([])
  expect(state.origins).toHaveLength(1)
  expect(state.origins[0]?.localStorage.map(({ name }) => name)).toEqual(['enket.home'])
  expect(await page.evaluate(() => indexedDB.databases())).toEqual([])
  expect(
    await page.evaluate(async () => [sessionStorage.length, ...(await caches.keys())]),
  ).toEqual([0])
  site.catalogue.set('/v1/latest.json', '{')
  await button(page, 'Change home').click()
  await button(page, 'Compare plans').click()
  await expect(page.getByRole('complementary')).toContainText('compare offline')
  await expect(page.locator('.reference')).toContainText(marker)
  expect(events).toEqual([])
  expect(unexpected).toEqual([])
  await page.reload()
  await expect(page.getByRole('heading', { name: 'We couldn’t load the plans' })).toBeFocused()
  await button(page, 'Change home').click()
  await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('5000')
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(2)
  await expect(page.locator('body')).not.toContainText(marker)
  expect(page.url()).toBe(site.url)
  expect(unexpected).toEqual([])
  expect(events).toEqual([])
  for (const { path, referer } of site.requests) {
    expect(path).not.toMatch(/[#?]|private-marker/)
    if (referer) expect(referer).not.toMatch(/[#?]|private-marker/)
  }
})
