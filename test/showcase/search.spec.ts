import { expect, test } from '@playwright/test'
import { accessible, fields, open } from './fixture.ts'

test('Plan search · preserve ID text and clear without leaving the field', async ({
  page,
}, info) => {
  const offline = await open(page, 'components-plan-search--empty')
  const url = page.url()
  const search = page.getByRole('searchbox', { name: 'Search plans' })
  const clear = page.getByRole('button', { name: 'Clear search' })
  await expect(search).toHaveAccessibleDescription('Name, retailer or ID')
  await expect(clear).toHaveCount(0)
  expect((await fields(page)).values).toEqual({ search: '' })
  await page.keyboard.press('Tab')
  await expect(search).toBeFocused()
  await expect(search).toHaveCSS('outline-style', 'solid')
  const id = ' 00001234@EXAMPLE '
  await search.fill(id)
  expect((await fields(page)).values).toEqual({ search: id })
  await expect(page.getByRole('status')).toBeEmpty()
  await expect(clear).toHaveAttribute('type', 'button')
  await accessible(page)
  if (info.project.use.hasTouch) await clear.tap()
  else {
    await page.keyboard.press('Tab')
    await expect(clear).toBeFocused()
    await expect(clear).toHaveCSS('outline-style', 'solid')
    await page.keyboard.press('Enter')
  }
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(clear).toHaveCount(0)
  await search.fill('Evening Boost')
  await search.press('Escape')
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(page).toHaveURL(url)
  offline()
})

for (const [story, expected] of [
  ['plan-name', '1 match'],
  ['retailer', '3 matches'],
  ['no-matches', 'No matches. Try a shorter search or check your filters.'],
] as const) {
  test('Search feedback · ' + story + ' applies only to the matching query', async ({ page }) => {
    const offline = await open(page, 'components-plan-search--' + story)
    const status = page.getByRole('status')
    await expect(status).toHaveText(expected)
    await accessible(page)
    await page.getByRole('searchbox').fill('A different retailer')
    await expect(status).toBeEmpty()
    await page.getByRole('button', { name: 'Clear search' }).click()
    await expect(status).toBeEmpty()
    offline()
  })
}

test('Sort by · offer all five national choices and explain cost order', async ({ page }) => {
  const offline = await open(page, 'components-plan-sort--retailer')
  const sort = page.getByRole('combobox', { name: 'Sort by' })
  await expect(sort).toHaveValue('retailer')
  await expect(sort.getByRole('option')).toHaveText([
    'Retailer A–Z',
    'Plan name A–Z',
    'Annual cost',
    'Summer cost',
    'Winter cost',
  ])
  await page.keyboard.press('Tab')
  await expect(sort).toBeFocused()
  await expect(sort).toHaveCSS('outline-style', 'solid')
  // Native select popups handle arrow keys differently across platforms.
  await page.keyboard.press('p')
  await expect(sort).toHaveValue('name')
  await expect(page.getByRole('status')).toBeEmpty()
  for (const period of ['annual', 'summer', 'winter']) {
    await sort.selectOption(period)
    await expect(sort).toHaveValue(period)
    await expect(sort).toHaveAccessibleDescription(/Lowest cost first.*Missing estimates come last/)
  }
  await accessible(page)
  await sort.selectOption({ label: 'Retailer A–Z' })
  await expect(sort).toHaveValue('retailer')
  await expect(page.getByRole('status')).toBeEmpty()
  offline()
})

for (const story of ['plan-sort--plan-name', 'plan-search--no-matches']) {
  test(story + ' · fit the controls at 320 px with enlarged text', async ({ page }, info) => {
    const offline = await open(page, 'components-' + story, info.project.name === 'phone')
    await page.setViewportSize({ width: 320, height: 844 })
    for (const size of [16, 32]) {
      const issues = await page.locator('#storybook-root').evaluate((root, px) => {
        document.documentElement.style.fontSize = px + 'px'
        const problems: string[] = []
        if (
          document.documentElement.scrollWidth > innerWidth ||
          root.scrollWidth > root.clientWidth + 1
        )
          problems.push('horizontal scrolling')
        for (const field of root.querySelectorAll('button,input,select')) {
          const rect = field.getBoundingClientRect()
          if (rect.width < 44 || rect.height < 44) problems.push('small target')
        }
        const select = root.querySelector('select')
        if (select) {
          // A native select can clip its label without reporting horizontal overflow.
          const probe = select.cloneNode(true) as HTMLSelectElement
          probe.style.cssText = 'position:absolute;visibility:hidden;width:max-content'
          select.after(probe)
          if (probe.offsetWidth > select.offsetWidth + 1) problems.push('clipped option')
          probe.remove()
        }
        return problems
      }, size)
      expect(issues).toEqual([])
    }
    await accessible(page)
    offline()
  })
}
