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
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=0')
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
  await page.getByRole('combobox').selectOption({ label: 'west' })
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
  await expect(page.getByText(/current plan has been withdrawn/)).toBeVisible()
  await expect(page.getByText(/shortlisted version is no longer/)).toBeVisible()
  await expect(page.locator('.reference')).toContainText('Unavailable here')
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(button(page, 'Shortlist One price')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('main')).not.toContainText('Day saver')
})

test('An early device clock withholds results and an edit at the review deadline warns', async ({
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
  await expect(notice(page)).toContainText('due for review')
  expect(site.requests.filter((r) => r.path === latest)).toHaveLength(2)
})
