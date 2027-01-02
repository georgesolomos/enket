import { area, shift, appliances, localEdition } from './editions.ts'
import { recurring } from '../fixtures/national.ts'
import { expect, type Page } from '@playwright/test'
import { australianEdition } from '../fixtures/australia.ts'
import { pin } from '../helpers/households.ts'
import { accessible } from '../showcase/fixture.ts'
import { test, button, enter } from './fixture.ts'

const latest = '/v1/latest.json'
const notice = (page: Page) => page.getByRole('complementary', { name: 'Plan catalogue' })
const retry = (page: Page) => button(page, 'Try again')
const failure = (page: Page) => page.getByRole('heading', { name: 'We couldn’t load the plans' })
const result = (page: Page) => page.getByRole('heading', { name: 'Compare plans' })
async function resubmit(page: Page) {
  await button(page, 'Change home').click()
  await button(page, 'Compare plans').click()
}
test('A failed first load preserves the home and can retry without a coverage claim', async ({
  page,
  site,
}) => {
  const body = site.catalogue.get(latest)!
  site.catalogue.delete(latest)
  await enter(page, '5000')
  await expect(failure(page)).toBeFocused()
  await expect(page.getByRole('article')).toHaveCount(0)
  await accessible(page)
  site.catalogue.set(latest, body)
  await retry(page).click()
  await expect(result(page)).toBeFocused()
  await expect(page.locator('.home')).toContainText('10 kW solar · 32 kWh usable battery')
})

test('Missing Ausgrid file cannot reveal a previous Adelaide result or suggest no offers', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await button(page, 'Change home').click()
  await page.getByRole('textbox', { name: 'Postcode' }).fill('2113')
  await button(page, 'Compare plans').click()
  await page.getByRole('radio', { name: 'Ausgrid' }).check()
  const snapshot = JSON.parse(site.catalogue.get(latest)!).snapshot
  const files = new Map(site.catalogue)
  for (const path of files.keys())
    if (path !== latest && !path.endsWith(snapshot)) site.catalogue.delete(path)
  await button(page, 'Compare plans').click()
  await expect(failure(page)).toBeFocused()
  await expect(page.getByRole('main')).toContainText('Ausgrid')
  await expect(page.getByRole('main')).not.toContainText(/No reviewed plans|Reward|Base/)
  for (const [path, body] of files) site.catalogue.set(path, body)
  await retry(page).click()
  await expect(page.getByRole('banner')).toContainText('2113 · Ausgrid')
  await expect(page.getByRole('article')).toContainText('TIMER')
})

test('The retained snapshot ages during offline edits and preserves the reversal through retry', async ({
  page,
  site,
}) => {
  await enter(page, '5000', true, false)
  await pin(page, 'Base')
  const row = page.getByRole('article', { name: 'Export' })
  await expect(row).toContainText('$586.09 less')
  await page.context().setOffline(true)
  await resubmit(page)
  await expect(notice(page)).toBeFocused()
  await expect(notice(page)).toHaveAccessibleDescription(/1 day and 4 hours old.*compare offline/)
  await page.keyboard.press('Tab')
  await expect(notice(page).getByText('Catalogue details')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(retry(page)).toBeFocused()
  await page.clock.setFixedTime(new Date('2026-12-29T05:00:00Z'))
  await button(page, 'System settings').click()
  await page.getByRole('spinbutton', { name: 'Grid export in kW' }).fill('0')
  await expect(row).toContainText('$40.15 more')
  await expect(notice(page)).toContainText('1 day and 5 hours old')
  await notice(page).getByText('Catalogue details').click()
  await expect(notice(page).locator('dd')).toHaveText(Array(9).fill('1 day and 5 hours old'))
  await retry(page).click()
  await expect(notice(page)).toBeFocused()
  await expect(row).toContainText('$40.15 more')
  await page.context().setOffline(false)
  await retry(page).click()
  await expect(result(page)).toBeFocused()
  await expect(retry(page)).toHaveCount(0)
  await expect(row).toContainText('$40.15 more')
  await page.reload()
  await expect(row).toContainText('$40.15 more')
  expect(page.url()).toBe(site.url)
})

test('A local edit supersedes an unfinished retry, including late responses', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await expect(result(page)).toBeFocused()
  const body = site.catalogue.get(latest)!
  site.catalogue.set(latest, '{')
  await resubmit(page)
  await expect(notice(page)).toBeFocused()
  site.catalogue.set(latest, body)
  const gate = site.holdPointer()
  await retry(page).click()
  await gate.requested
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('Space')
  const chart = page.getByRole('region', { name: 'Cost by season' })
  await expect(chart).toContainText('$110.68 less')
  gate.release()
  await button(page, 'Shortlist Reward').click()
  await expect(page.getByRole('article', { name: 'Reward' })).toContainText('Shortlisted')
  await expect(chart).toContainText('$110.68 less')
  await expect(notice(page)).toContainText('compare offline')
})

test('A withdrawal can only remove the exact Day saver reference after verification', async ({
  page,
  site,
}) => {
  await enter(page, '6000')
  await button(page, 'Shortlist Day saver').click()
  await button(page, 'Add my current plan').click()
  await page.getByRole('combobox').selectOption({ label: 'West' })
  await page.getByRole('button', { name: /Use Day saver/ }).click()
  await expect(page.locator('.reference')).toContainText('Day saver')
  const next = await australianEdition(JSON.parse(site.catalogue.get(latest)!).snapshot)
  for (const [path, body] of next) site.catalogue.set(path, body)
  await page.context().setOffline(true)
  await resubmit(page)
  await expect(notice(page)).toBeFocused()
  await expect(page.locator('.reference')).toContainText('Day saver')
  await page.context().setOffline(false)
  await retry(page).click()
  await expect(page.getByRole('main').getByText(/current plan has been withdrawn/)).toBeVisible()
  await expect(page.getByRole('main').getByText(/shortlisted version is no longer/)).toBeVisible()
  await accessible(page)
  await expect(page.locator('.reference')).toContainText('Unavailable here')
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(button(page, 'Shortlist One price')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('main')).not.toContainText('Day saver')
})

test('An early clock is flagged but an older catalogue remains usable without a review deadline', async ({
  page,
  site,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-27T23:59:59Z'))
  await enter(page, '5000')
  await expect(page.getByRole('heading', { name: 'Check your device clock' })).toBeFocused()
  await expect(page.getByRole('article')).toHaveCount(0)
  await page.clock.setFixedTime(new Date('2027-01-03T23:59:59Z'))
  await retry(page).click()
  await expect(result(page)).toBeFocused()
  await expect(notice(page)).not.toContainText('due for review')
  await page.clock.setFixedTime(new Date('2027-01-04T00:00:00Z'))
  await button(page, 'Shortlist Base').click()
  await button(page, 'Shortlist · 1').click()
  await expect(notice(page)).toContainText('Catalogue is 7 days old')
  await expect(notice(page)).not.toContainText(/due for review|Review due|Review needed/)
  await expect(button(page, 'Shortlist Base')).toHaveAttribute('aria-pressed', 'true')
  expect(site.requests.filter((r) => r.path === latest)).toHaveLength(2)
})

async function failEdit(page: Page, lost = false) {
  await page.evaluate((lost) => {
    const send = Worker.prototype.postMessage
    Worker.prototype.postMessage = function ({ id }) {
      Worker.prototype.postMessage = send
      if (lost) this.dispatchEvent(new ErrorEvent('error', { cancelable: true }))
      else this.dispatchEvent(new MessageEvent('message', { data: { id, error: 'comparison' } }))
    }
  }, lost)
}
const menu = (page: Page) => page.getByRole('combobox', { name: 'Usage rates' })
const compare = (page: Page) => button(page, 'Compare shortlisted plans')

async function failRateChange(page: Page, lost = false) {
  await enter(page, '5000')
  for (const name of ['Reward', 'Export']) await button(page, 'Shortlist ' + name).click()
  await button(page, 'Shortlist · 2').click()
  await expect(compare(page)).toBeEnabled()
  await failEdit(page, lost)
  await menu(page).selectOption('single')
  await expect(retry(page)).toBeVisible()
  await expect(compare(page)).toBeDisabled()
}

test('Restoring All rates recovers the last valid shortlist without a refresh', async ({
  page,
  site,
}) => {
  await failRateChange(page)
  await menu(page).selectOption('any')
  await expect(compare(page)).toBeEnabled()
  await expect(retry(page)).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: /Updating comparison/ })).toHaveCount(0)
  await compare(page).click()
  await expect(page.getByRole('table')).toContainText('Reward')
  expect(site.requests.filter((r) => r.path === latest)).toHaveLength(1)
})

for (const mode of ['online', 'offline', 'lost worker']) {
  test('Retry an unapplied filter · ' + mode, async ({ page, site }) => {
    await failRateChange(page, mode === 'lost worker')
    await checkEditNotice(page)
    if (mode === 'offline') await page.context().setOffline(true)
    await retry(page).press('Enter')
    await expect(mode === 'offline' ? notice(page) : result(page)).toBeFocused()
    await expect(menu(page)).toHaveValue('single')
    await expect(page.getByRole('article')).toHaveCount(0)
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(site.requests.filter((r) => r.path === latest)).toHaveLength(mode === 'offline' ? 1 : 2)
  })
}

async function checkEditNotice(page: Page) {
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Changes weren’t applied')
  await expect(page.getByRole('status').filter({ hasText: /Updating comparison/ })).toHaveCount(0)
  await expect(retry(page)).toBeFocused()
  await expect(retry(page)).toBeInViewport()
  const box = await retry(page).boundingBox()
  expect(box?.height).toBeGreaterThanOrEqual(44)
  expect(box?.width).toBeGreaterThanOrEqual(44)
  await accessible(page)
}

test('A local star survives retrying the current plan on a limited supply', async ({
  page,
  site,
}) => {
  await enter(page, '6000')
  const star = button(page, 'Shortlist Day saver')
  await expect(star).toBeVisible()
  await failEdit(page)
  await star.click()
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Add my current plan').click()
  await page.getByRole('combobox').selectOption({ label: 'West' })
  await page.getByRole('button', { name: /Use Day saver/ }).click()
  await checkEditNotice(page)
  await retry(page).click()
  await expect(result(page)).toBeFocused()
  await expect(page.locator('.reference')).toContainText('Day saver')
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  expect(site.requests.filter((r) => r.path === latest)).toHaveLength(2)
})

test('Losing the last recurring offer leaves the remaining examples visible without a reload', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await pin(page, 'Reward')
  await button(page, 'Shortlist Reward').click()
  await button(page, 'Evening boost').click()
  await expect(button(page, 'Evening boost')).toHaveAttribute('aria-pressed', 'true')
  const next = await localEdition(
    [appliances(), shift()],
    JSON.parse(site.catalogue.get(latest)!).snapshot,
    [recurring(area, 'REWARD1@EME').key],
  )
  for (const [path, body] of next) site.catalogue.set(path, body)
  await resubmit(page)
  await expect(page.getByRole('main')).toContainText('current plan has been withdrawn')
  await expect(page.getByRole('article')).toHaveCount(2)
  for (const name of ['Move appliances', 'Noon shift']) {
    await expect(button(page, 'Shortlist ' + name)).toHaveAttribute('aria-pressed', 'false')
  }
  await expect(page.locator('.reference')).toContainText('Unavailable here')
  await expect(button(page, 'Evening boost')).toHaveCount(0)
  await accessible(page)
})
