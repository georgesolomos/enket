import { test, expect } from './fixture.ts'

test('File exchange · ignore saved prices and recover after bad units offline', async ({
  page,
  net,
  home,
}) => {
  await home.visit(true, false)
  await home.pin('BASE1@EME')
  await expect(home.plan('EXPORT1@EME')).toContainText('Save $637.82')
  expect(net.paths.slice(0, 4).sort()).toEqual(['/', '/app.js', '/style.css', '/worker.js'])
  expect(net.paths.slice(4)).toEqual([
    '/v1/latest.json',
    expect.stringMatching(/^\/v1\/objects\/[a-f0-9]{64}$/),
    expect.stringMatching(/^\/v1\/objects\/[a-f0-9]{64}$/),
  ])
  net.offline = true
  const profile = await home.save('profile')
  const results = JSON.parse(await home.save('results'))
  results.estimates[0].annualAUD = '999999'
  await home.button('Edit assumptions').click()
  await home.edit('Export limit (kW)', '0')
  await expect(home.plan('EXPORT1@EME')).toContainText('Pay $40.15')
  await home.load(profile.replace('kWh', 'Wh'))
  await expect(page.getByRole('alert')).toContainText('Check version')
  await expect(home.plan('EXPORT1@EME')).toContainText('Pay $40.15')
  await home.load(JSON.stringify(results))
  await expect(home.plan('EXPORT1@EME')).toContainText('Save $637.82')
  await expect(home.plan('BASE1@EME')).toContainText('$1,555.52')
  await home.button('Remove current').click()
  await expect(home.button('Add my current plan')).toBeVisible()
  await home.load(profile)
  await expect(home.plan('EXPORT1@EME')).toContainText('Save $637.82')
})
test('Redirect · reject before following and keep the local comparison', async ({
  net,
  page,
  home,
}) => {
  await home.visit(false, true)
  await expect(home.plan('FREE1@EME')).toBeVisible()
  await page.getByLabel('Search plans').fill('private-marker')
  await home.button('Apply filters').click()
  await expect(page.getByText('0 alternatives')).toBeVisible()
  net.redirect = true
  await home.button('Refresh catalogue').click()
  await expect(page.getByText(/Update failed/)).toBeVisible()
  expect(net.paths).toHaveLength(8)
  net.offline = true
  await home.button('All matches').click()
  await expect(home.plan('FREE1@EME')).toContainText('5.2 kWh')
})
test('Cold failure · no diagnostic or profile in the page, retry recovers', async ({
  home,
  page,
  net,
}) => {
  const pointer = net.files.get('/v1/latest.json')!
  net.files.set('/v1/latest.json', 'private-marker')
  await home.visit(true, true)
  await expect(page.getByRole('alert')).toContainText('No compatible')
  await expect(page.locator('body')).not.toContainText('private-marker')
  net.files.set('/v1/latest.json', pointer)
  await home.button('Retry download').click()
  await expect(home.plan('EXPORT1@EME')).toBeVisible()
})
test('Interrupted refresh · an offline edit wins and stays in effect', async ({
  page,
  net,
  home,
}) => {
  await home.visit(true, false)
  await home.pin('BASE1@EME')
  const held = Promise.withResolvers<void>()
  const waiting = Promise.withResolvers<void>()
  net.stall = () => {
    waiting.resolve()
    return held.promise
  }
  try {
    await home.button('Refresh catalogue').click()
    await waiting.promise
    net.offline = true
    await home.button('Edit assumptions').click()
    await home.edit('Export limit (kW)', '0')
    await expect(home.plan('EXPORT1@EME')).toContainText('Pay $40.15')
  } finally {
    held.resolve()
  }
  await home.choose('Sort by', 'annual')
  await home.button('Apply filters').click()
  await expect(page.getByRole('article').first()).toHaveAccessibleName('BASE1@EME')
  await expect(home.plan('EXPORT1@EME')).toContainText('Pay $40.15')
})
