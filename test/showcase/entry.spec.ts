import { test, expect, type Page } from '@playwright/test'
import { open, accessible } from './fixture.ts'

// Read native fields without submitting any data or needing a page story.
function fields(page: Page) {
  return page.locator('#storybook-root').evaluate((root) => {
    const form = document.createElement('form')
    form.append(root.cloneNode(true))
    return { valid: form.checkValidity(), values: Object.fromEntries(new FormData(form)) }
  })
}

test('Postcode · require four digits, keep a leading zero and reject a fifth digit', async ({
  page,
}) => {
  const offline = await open(page, 'components-postcode--empty')
  const input = page.getByRole('textbox', { name: 'Postcode' })
  await expect(input).toHaveAttribute('inputmode', 'numeric')
  await expect(input).toHaveValue('')
  await expect(page.getByRole('alert')).toHaveCount(0)
  for (const code of ['', '800', '0x00', '08000']) {
    await input.fill(code)
    await input.press('Tab')
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveAccessibleDescription(/four digits/)
    expect((await fields(page)).valid).toBe(false)
  }
  await accessible(page)
  await input.fill('0800')
  await expect(input).toHaveAttribute('aria-invalid', 'false')
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(await fields(page)).toEqual({ valid: true, values: { postcode: '0800' } })
  offline()
})

test('A required ownership answer starts blank and can be corrected by keyboard', async ({
  page,
}) => {
  const offline = await open(page, 'components-yes-or-no--required')
  const group = page.getByRole('group', { name: 'Do you have solar?' })
  await expect(group).toHaveAccessibleDescription('Choose Yes or No.')
  const yes = group.getByRole('radio', { name: 'Yes' })
  await page.keyboard.press('Tab')
  await expect(yes).toBeFocused()
  await expect(group.locator('label:has(:focus-visible)')).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Space')
  await expect(yes).toBeChecked()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.keyboard.press('ArrowRight')
  await expect(group.getByRole('radio', { name: 'No' })).toBeChecked()
  await accessible(page)
  offline()
})

test('All four equipment combinations work without entering sizes', async ({ page, context }) => {
  const battery = await context.newPage()
  const solarOffline = await open(page, 'components-equipment-question--solar')
  const batteryOffline = await open(battery, 'components-equipment-question--battery')
  for (const control of [page, battery]) {
    await expect(control.getByRole('radio', { checked: true })).toHaveCount(0)
    await expect(control.getByRole('spinbutton')).toHaveCount(0)
    expect(await fields(control)).toEqual({ valid: false, values: {} })
  }
  for (const solar of [true, false]) {
    await page.getByRole('radio', { name: solar ? 'Yes' : 'No' }).check()
    for (const storage of [true, false]) {
      await battery.getByRole('radio', { name: storage ? 'Yes' : 'No' }).check()
      expect(await fields(page)).toEqual({
        valid: true,
        values: solar ? { solar: 'true', solarKW: '' } : { solar: 'false' },
      })
      expect(await fields(battery)).toEqual({
        valid: true,
        values: storage ? { battery: 'true', usableKWh: '' } : { battery: 'false' },
      })
    }
  }
  solarOffline()
  batteryOffline()
})

for (const [equipment, label, example] of [
  ['solar', 'Solar capacity in kW', '10 kW'],
  ['battery', 'Usable battery capacity in kWh', '32 kWh'],
] as const) {
  test(
    equipment + ' · optional example, national size limits and hidden drafts',
    async ({ page }) => {
      const offline = await open(page, 'components-equipment-question--' + equipment)
      const yes = page.getByRole('radio', { name: 'Yes' })
      await yes.press('Space')
      await expect(yes).toBeFocused()
      await page.keyboard.press('Tab')
      const size = page.getByRole('spinbutton', { name: label })
      await expect(size).toBeFocused()
      await expect(size).toHaveValue('')
      await expect(size).toHaveAccessibleDescription('Leave blank for a ' + example + ' example.')
      for (const bad of ['-1', '0', '100.01', '0.001']) {
        await size.fill(bad)
        await size.press('Shift+Tab')
        await expect(size).toHaveAttribute('aria-invalid', 'true')
        await expect(page.getByRole('alert')).toContainText('two decimal places')
        expect((await fields(page)).valid).toBe(false)
      }
      await page.getByRole('radio', { name: 'No' }).check()
      await expect(size).toHaveCount(0)
      expect(await fields(page)).toEqual({ valid: true, values: { [equipment]: 'false' } })
      await yes.check()
      await expect(size).toHaveValue('0.001')
      await expect(size).toHaveAttribute('aria-invalid', 'true')
      for (const good of ['0.01', '100', '6.65', '']) {
        await size.fill(good)
        await size.press('Shift+Tab')
        await expect(size).toHaveValue(good)
        await expect(page.getByRole('alert')).toHaveCount(0)
        expect((await fields(page)).valid).toBe(true)
      }
      await accessible(page)
      offline()
    },
  )
}

for (const [story, label, type] of [
  ['primary', 'Compare plans', 'submit'],
  ['secondary', 'Try the Adelaide example', 'button'],
  ['disabled', 'Comparing plans…', 'button'],
] as const) {
  test('Action button · ' + story, async ({ page }) => {
    const offline = await open(page, 'components-action-button--' + story)
    const button = page.getByRole('button', { name: label, exact: true })
    await expect(button).toHaveAttribute('type', type)
    if (story === 'disabled') await expect(button).toBeDisabled()
    else {
      await page.keyboard.press('Tab')
      await expect(button).toBeFocused()
      await expect(button).toHaveCSS('outline-style', 'solid')
    }
    await accessible(page)
    offline()
  })
}

for (const story of [
  'equipment-question--battery-with-example',
  'postcode--incomplete',
  'capacity--invalid',
  'action-button--secondary',
]) {
  test(story + ' · fits at 320px with enlarged text', async ({ page }, info) => {
    const offline = await open(page, 'components-' + story, info.project.name === 'phone')
    await page.setViewportSize({ width: 320, height: 844 })
    for (const size of [16, 32]) {
      const overflow = await page.evaluate((px) => {
        document.documentElement.style.fontSize = px + 'px'
        return Array.from(
          document.querySelectorAll('html,#storybook-root,.entry-row,label,button,input,small'),
        )
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.tagName)
      }, size)
      expect(overflow).toEqual([])
    }
    await accessible(page)
    offline()
  })
}
