import { expect } from '@playwright/test'
import { test, button, enter } from './fixture.ts'

for (const [code, network, expected] of [
  ['2113', 'Ausgrid', '12:00–15:00 listed'],
  ['2113', 'Endeavour', 'missing a price unit'],
  ['2648', 'Essential Energy Far West', 'missing a price unit'],
  ['2648', 'Essential Energy Standard', 'No reviewed plans for this network'],
  ['2648', 'Essential Energy', 'No reviewed plans for this network'],
] as const) {
  test(code + ' · ' + network, async ({ page, site }) => {
    await enter(page, code)
    await expect(page.getByRole('heading', { name: /Which electricity network/ })).toBeFocused()
    await expect(page.getByRole('radio')).toHaveCount(code === '2648' ? 3 : 2)
    await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
    await page.getByRole('radio', { name: network, exact: true }).check()
    await button(page, 'Compare plans').click()
    await expect(page.getByRole('main')).toContainText(expected)
    if (expected.startsWith('No')) {
      await expect(page.getByRole('main')).toContainText('Enket lists ' + network + ' for ' + code)
      await expect(page.getByRole('article')).toHaveCount(0)
    } else {
      await expect(page.getByRole('banner')).toContainText(code + ' · ' + network)
      await expect(page.getByRole('article')).toHaveCount(1)
    }
    expect(page.url()).toBe(site.url + `#postcode=${code}&solar=10&battery=32`)
  })
}

test('Town supply must be confirmed even with just one network', async ({ page, site }) => {
  await enter(page, '6725')
  const town = page.getByRole('checkbox')
  await expect(town).not.toBeChecked()
  await button(page, 'Compare plans').click()
  await expect(town).toBeFocused()
  await town.check()
  await button(page, 'Compare plans').click()
  await expect(page.getByRole('article')).toContainText('Horizon Power · Town supply only')
  await expect(page.getByRole('article').locator('dd')).toHaveText(['$4.98', '$4.98'])
  expect(page.url()).toBe(site.url + `#postcode=6725&solar=10&battery=32`)
})

test('Unsupported postcode keeps the draft, and another postcode can load outside the story', async ({
  page,
  site,
}) => {
  await enter(page, '0872')
  await expect(
    page.getByRole('heading', { name: 'Enket doesn’t cover this postcode' }),
  ).toBeFocused()
  await button(page, 'Change home').click()
  const code = page.getByRole('textbox', { name: 'Postcode' })
  await expect(code).toHaveValue('0872')
  await code.fill('0800')
  await button(page, 'Compare plans').click()
  await expect(page.getByRole('banner')).toContainText('0800 · Power and Water')
  await expect(page.getByRole('article')).toHaveCount(2)
  expect(page.url()).toBe(site.url + `#postcode=0800&solar=10&battery=32`)
})
