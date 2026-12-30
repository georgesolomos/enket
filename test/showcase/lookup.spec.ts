import { expect, test } from '@playwright/test'
import { accessible, open } from './fixture.ts'

const story = 'components-current-plan--'
const add = 'Add my current plan'
const change = 'Change current plan'
const manual = 'Enter or edit rates'

test('Current plan · skip or use the exact closed version outside filters', async ({
  page,
}, info) => {
  const offline = await open(page, story + 'add')
  const url = page.url()
  const launch = page.getByRole('button', { name: add })
  const dialog = page.getByRole('dialog', { name: 'My current plan' })
  const retailer = dialog.getByRole('combobox', { name: 'Retailer' })
  await page.keyboard.press('Tab')
  await expect(launch).toBeFocused()
  await launch.press('Enter')
  await expect(retailer).toBeFocused()
  await expect(retailer.getByRole('option')).toHaveText(['Choose…', 'Banksia', 'Wattle', 'Other'])
  await expect(dialog.getByRole('textbox')).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Clear current plan' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(launch).toBeFocused()

  await launch.press('Enter')
  await retailer.selectOption('Wattle')
  await expect(dialog.getByRole('status')).toContainText('3 matches')
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Find by plan ID' })).toBeFocused()
  await page.keyboard.press('Enter')
  const id = dialog.getByRole('textbox', { name: 'Exact plan ID' })
  await expect(id).toBeFocused()
  await expect(id).toHaveAccessibleDescription(/full suffix/)
  await expect(dialog.getByRole('status')).toBeEmpty()
  await id.fill(' 00124@EME ')
  await expect(dialog.getByRole('status')).toContainText('2 matches')
  const options = dialog.getByRole('button', { name: /^Use Sun Saver/ })
  await expect(options).toHaveCount(2)
  const recent = options.filter({ hasText: '00124@EME · From 1 Dec 2026' })
  const old = options.filter({ hasText: '00124@EME · From 1 July 2026' })
  await expect(recent).toContainText('$1.10/day')
  await expect(old).toContainText('$1.25/day')
  await expect(dialog).not.toContainText('GST')
  await expect(old).toContainText('Closed to new customers')
  await expect(old).toContainText('Outside filters')
  await accessible(page)
  if (info.project.use.hasTouch) await old.tap()
  else {
    await page.keyboard.press('Tab')
    await expect(recent).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(old).toBeFocused()
    await expect(old).toHaveCSS('outline-style', 'solid')
    await page.keyboard.press('Enter')
  }
  await expect(dialog).toHaveCount(0)
  const chosen = page.getByRole('status')
  await expect(chosen).toContainText('Wattle · Sun Saver')
  await expect(chosen).toContainText('00124@EME · From 1 July 2026')
  await expect(chosen).toContainText('Outside filters')
  const edit = page.getByRole('button', { name: change })
  await expect(edit).toBeFocused()
  await accessible(page)
  await edit.click()
  await expect(old).toContainText('Current plan')
  await expect(recent).not.toContainText('Current plan')
  await recent.click()
  await expect(chosen).toContainText('00124@EME · From 1 Dec 2026')
  await expect(chosen).not.toContainText('Outside filters')
  await expect(page).toHaveURL(url)
  offline()
})

test('Current plan · keep drafts by method and reset both for a different retailer', async ({
  page,
}) => {
  const offline = await open(page, story + 'by-name')
  const dialog = page.getByRole('dialog')
  const name = dialog.getByRole('textbox', { name: 'Plan name' })
  await expect(name).toHaveValue('Saver')
  await name.fill('pLus')
  await expect(dialog.getByRole('status')).toHaveText('1 match')
  await expect(dialog.getByRole('button', { name: /^Use/ })).toContainText('Controlled load')
  await dialog.getByText('Find by plan ID').click()
  const id = dialog.getByRole('textbox', { name: 'Exact plan ID' })
  await id.fill('00124')
  await expect(dialog.getByRole('status')).toContainText('No match')
  await dialog.getByText('Search by name').click()
  await expect(name).toBeFocused()
  await expect(name).toHaveValue('pLus')
  await dialog.getByText('Find by plan ID').click()
  await expect(id).toHaveValue('00124')
  await dialog.getByRole('combobox').selectOption('Banksia')
  await expect(name).toHaveValue('')
  await dialog.getByText('Find by plan ID').click()
  await expect(id).toHaveValue('')
  await id.fill('00124@EME')
  const only = dialog.getByRole('button', { name: /^Use/ })
  await expect(only).toContainText('Day Break')
  await expect(only).toContainText('Daily charge unknown')
  await only.click()
  await expect(page.getByRole('status')).toContainText('Banksia · Day Break')
  offline()
})

test('Current plan · cancel and Escape preserve the exact pin, clear removes it', async ({
  page,
}) => {
  const offline = await open(page, story + 'change')
  const dialog = page.getByRole('dialog')
  const edit = page.getByRole('button', { name: change })
  const cancel = dialog.getByRole('button', { name: 'Cancel' })
  await expect(cancel).toBeInViewport({ ratio: 1 })
  await expect(dialog.getByRole('combobox')).toBeFocused()
  await dialog.getByRole('button', { name: /Use Sun Saver Plus/ }).scrollIntoViewIfNeeded()
  await expect(dialog.getByText(manual)).toBeInViewport({ ratio: 1 })
  await expect(cancel).toBeInViewport({ ratio: 1 })
  for (const exit of ['Cancel', 'Escape']) {
    await expect(dialog.getByRole('combobox')).toHaveValue('Wattle')
    await expect(dialog.getByRole('textbox')).toHaveValue('')
    await dialog.getByRole('textbox').fill('missing')
    if (exit === 'Cancel') await dialog.getByText('Cancel').click()
    else await page.keyboard.press('Escape')
    await expect(edit).toBeFocused()
    await expect(page.getByRole('status')).toContainText('1 Dec 2026')
    await edit.click()
  }
  await dialog.getByText('Clear current plan').click()
  await expect(page.getByRole('button', { name: add })).toBeFocused()
  await expect(page.getByRole('status')).toBeEmpty()
  offline()
})

test('Current plan · losing the selected revision never substitutes a similar one', async ({
  page,
}) => {
  const offline = await open(page, story + 'unavailable')
  await expect(page.getByRole('status')).toContainText('Current plan unavailable')
  await expect(page.getByRole('status')).not.toContainText('Sun Saver')
  await page.getByRole('button', { name: change }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('combobox')).toHaveValue('')
  await dialog.getByRole('combobox').selectOption({ label: 'Other' })
  await expect(dialog.getByRole('status')).toContainText('Retailer missing')
  await expect(dialog.getByRole('textbox')).toHaveCount(0)
  await dialog.getByText('Clear current plan').click()
  await expect(page.getByRole('button', { name: add })).toBeFocused()
  offline()
})

for (const [state, message] of [
  ['no-match', 'No match'],
  ['no-local-plans', 'No local plans'],
] as const) {
  test(
    'Current plan · ' + state + ' offers rate entry without applying any prices',
    async ({ page }) => {
      const offline = await open(page, story + state)
      const dialog = page.getByRole('dialog')
      await expect(dialog.getByRole('status')).toContainText(message)
      await expect(dialog.getByRole('button', { name: /^Use/ })).toHaveCount(0)
      await accessible(page)
      await dialog.getByRole('button', { name: manual }).click()
      await expect(dialog.getByRole('textbox', { name: 'Daily supply ($/day)' })).toHaveValue('')
      await dialog.getByText('Back to plan search').click()
      if (state === 'no-local-plans')
        await expect(dialog.getByRole('button', { name: manual })).toBeFocused()
      else await expect(dialog.getByRole('combobox')).toBeFocused()
      await dialog.getByText('Cancel').click()
      await expect(page.getByRole('button', { name: add })).toBeFocused()
      offline()
    },
  )
}

for (const state of ['same-plan-id', 'change', 'outside-filters']) {
  test(
    'Current plan · ' + state + ' fits a narrow screen with doubled text',
    async ({ page }, info) => {
      const offline = await open(page, story + state, info.project.name === 'phone')
      if (state !== 'outside-filters') await expect(page.getByRole('dialog')).toBeVisible()
      await page.setViewportSize({ width: 320, height: 844 })
      for (const size of [16, 32]) {
        const problems = await page.locator('#storybook-root').evaluate((root, px) => {
          document.documentElement.style.fontSize = px + 'px'
          const issues: string[] = []
          for (const element of [
            document.documentElement,
            root,
            ...root.querySelectorAll('dialog,button,select,input,span,strong,p,label'),
          ]) {
            if (!element.clientWidth || element.classList.contains('visually-hidden')) continue
            if (element.scrollWidth > element.clientWidth + 1)
              issues.push('overflow ' + element.tagName)
            if (
              element.matches('button,input,select') &&
              element.getBoundingClientRect().height < 44
            )
              issues.push('small target ' + element.tagName)
          }
          const select = root.querySelector('select')
          if (select) {
            const probe = select.cloneNode(true) as HTMLSelectElement
            probe.style.cssText = 'position:absolute;visibility:hidden;width:max-content'
            select.after(probe)
            if (probe.offsetWidth > select.offsetWidth + 1) issues.push('clipped retailer')
            probe.remove()
          }
          return issues
        }, size)
        expect(problems).toEqual([])
      }
      await accessible(page)
      offline()
    },
  )
}
