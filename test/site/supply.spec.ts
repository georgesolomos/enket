import { accessible } from '../showcase/fixture.ts'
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
  const hold = site.holdPointer()
  try {
    await button(page, 'Compare plans').click()
    await hold.requested
    await expect(town).toBeDisabled()
    await expect(button(page, 'Checking for plans…')).toBeDisabled()
    await expect(button(page, 'Checking for plans…')).toHaveAttribute('aria-busy', 'true')
  } finally {
    hold.release()
  }
  await expect(page.getByRole('article')).toContainText('Horizon Power · Town supply only')
  await expect(page.getByRole('article').locator('dd')).toHaveText([
    '$4.98',
    '$4.98',
    '$5.14',
    '$3.52',
  ])
  await accessible(page)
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
  await accessible(page)
  await button(page, 'Change home').click()
  const code = page.getByRole('textbox', { name: 'Postcode' })
  await expect(code).toHaveValue('0872')
  await code.fill('0800')
  await button(page, 'Compare plans').click()
  await expect(page.getByRole('banner')).toContainText('0800 · Power and Water')
  await expect(page.getByRole('article')).toHaveCount(2)
  expect(page.url()).toBe(site.url + `#postcode=0800&solar=10&battery=32`)
})

test('A delayed Ausgrid lookup keeps the submitted network and offers together', async ({
  page,
  site,
}) => {
  await enter(page, '2113')
  const ausgrid = page.getByRole('radio', { name: 'Ausgrid' })
  const other = page.getByRole('radio', { name: 'Endeavour' })
  await accessible(page)
  await ausgrid.check()
  const hold = site.holdPointer()
  try {
    await button(page, 'Compare plans').click()
    await hold.requested
    await other.click({ force: true })
    await expect(other).not.toBeChecked()
    await expect(other).toBeDisabled()
    await expect(ausgrid).toBeChecked()
    await expect(button(page, 'Checking for plans…')).toBeDisabled()
    await expect(button(page, 'Checking for plans…')).toHaveAttribute('aria-busy', 'true')
    await expect(button(page, 'Change home')).toBeEnabled()
  } finally {
    hold.release()
  }
  await expect(page.getByRole('banner')).toContainText('2113 · Ausgrid')
  await expect(page.getByRole('article')).toContainText('12:00–15:00 listed')
})

test('Change home cancels a delayed network answer', async ({ page, site }) => {
  await enter(page, '2113')
  await page.getByRole('radio', { name: 'Ausgrid' }).check()
  const hold = site.holdPointer()
  try {
    await button(page, 'Compare plans').click()
    await hold.requested
    await button(page, 'Change home').click()
    const postcode = page.getByRole('textbox', { name: 'Postcode' })
    await expect(postcode).toBeFocused()
    await postcode.fill('5000')
    await button(page, 'Compare plans').click()
  } finally {
    hold.release()
  }
  await expect(page.getByRole('banner')).toContainText('5000')
  await expect(page.getByRole('article')).toHaveCount(5)
})
