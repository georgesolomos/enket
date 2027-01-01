import { expect, test } from '@playwright/test'
import { accessible, expectOptionsToFit, fields, open } from './fixture.ts'

test('The rate menu starts unrestricted and changes by keyboard', async ({ page }) => {
  const offline = await open(page, 'components-rate-filter--all-rates')
  const rates = page.getByRole('combobox', { name: 'Usage rates' })
  await expect(rates.getByRole('option')).toHaveText(['All rates', 'Time of use', 'Single rate'])
  await expect(rates).toHaveValue('any')
  await page.keyboard.press('Tab')
  await expect(rates).toBeFocused()
  await rates.press('t')
  await expect(rates).toHaveValue('timed')
  await rates.selectOption({ label: 'Single rate' })
  await expect(rates).toHaveValue('single')
  await accessible(page)
  offline()
})

test('Controlled load starts on No and explains the separate circuit', async ({ page }) => {
  const offline = await open(page, 'components-segmented-selectors--defaults')
  const circuit = page.getByRole('group', { name: 'Controlled load' })
  await expect(circuit).toHaveAccessibleDescription(/off-peak hot water.*Check your bill/)
  await expect(circuit.getByRole('radio')).toHaveCount(2)
  await expect(circuit.getByRole('radio', { name: 'No' })).toBeChecked()
  expect((await fields(page)).values).toEqual({ circuit: 'no' })
  await page.keyboard.press('Tab')
  await expect(circuit.getByRole('radio', { name: 'No' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(circuit.getByRole('radio', { name: 'Yes' })).toBeChecked()
  await expect(circuit.locator('label:has(:focus-visible)')).toHaveCSS('outline-style', 'solid')
  expect((await fields(page)).values).toEqual({ circuit: 'yes' })
  await expect(page.getByRole('status')).toContainText('can’t compare whole-home costs')
  await accessible(page)
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('status')).toBeEmpty()
  offline()
})

for (const [home, vpp, evening] of [
  ['solar-and-battery', true, true],
  ['battery-only', true, false],
  ['solar-only', false, false],
  ['neither', false, false],
] as const) {
  test(home + ' · only relevant filters appear and all start off', async ({ page }, info) => {
    const offline = await open(page, 'components-plan-filters--' + home)
    const group = page.getByRole('group', { name: 'Combine filters' })
    await expect(group.getByRole('button', { name: 'No required VPP' })).toHaveCount(Number(vpp))
    await expect(group.getByRole('button', { name: 'Evening boost' })).toHaveCount(Number(evening))
    await expect(group.getByRole('button', { pressed: false })).toHaveCount(
      2 + Number(vpp) + Number(evening),
    )
    await expect(group.getByRole('button', { name: 'Clear filters' })).toHaveCount(0)
    const free = group.getByRole('button', { name: vpp ? 'Free charging' : 'Free window' })
    const shortlist = group.getByRole('button', { name: 'Shortlist · 0' })
    for (const button of [free, shortlist]) {
      if (info.project.use.hasTouch) await button.tap()
      else await button.click()
      await expect(button).toHaveAttribute('aria-pressed', 'true')
    }
    await expect(group.getByRole('button', { pressed: true })).toHaveCount(2)
    await expect(page.getByRole('status')).toHaveCount(0)
    await free.press('Space')
    await expect(shortlist).toHaveAttribute('aria-pressed', 'true')
    await expect(free).toHaveAttribute('aria-pressed', 'false')
    offline()
  })
}

test('Each filter switches off independently without an extra control', async ({ page }) => {
  const offline = await open(page, 'components-plan-filters--combined')
  const free = page.getByRole('button', { name: 'Free charging' })
  const shortlist = page.getByRole('button', { name: 'Shortlist · 3' })
  await expect(free).toHaveAttribute('aria-pressed', 'true')
  await expect(shortlist).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'No required VPP' }).press('Space')
  await page.getByRole('button', { name: 'Evening boost' }).press('Enter')
  await expect(page.getByRole('button', { pressed: true })).toHaveCount(4)
  await expect(page.getByRole('status')).toHaveCount(0)
  await accessible(page)
  const clear = page.getByRole('button', { name: 'Clear filters' })
  await page.getByRole('button', { name: 'No required VPP' }).press('Space')
  await page.getByRole('button', { name: 'Evening boost' }).press('Space')
  await shortlist.press('Space')
  await free.press('Space')
  await expect(clear).toHaveCount(0)
  await expect(free).toBeFocused()
  await expect(free).toHaveCSS('outline-style', 'solid')
  await expect(page.getByRole('button', { pressed: false })).toHaveCount(4)
  await expect(shortlist).toBeVisible()
  offline()
})

for (const [story, name] of [
  ['filter-toggle--off', 'Free window'],
  ['shortlist-star--unstarred', 'Shortlist Sun Saver'],
  ['shortlist-filter--with-stars', 'Shortlist · 2'],
] as const) {
  test(story + ' · toggle by keyboard with a stable name', async ({ page }) => {
    const offline = await open(page, 'components-' + story)
    const button = page.getByRole('button', { name, exact: true })
    await expect(button).toHaveAttribute('type', 'button')
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press('Tab')
    await expect(button).toBeFocused()
    await page.keyboard.press('Space')
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(button).toBeFocused()
    await accessible(page)
    await page.keyboard.press('Enter')
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    offline()
  })
}

for (const story of [
  'segmented-selectors--separate-circuit',
  'rate-filter--time-of-use',
  'plan-filters--combined',
]) {
  test(story + ' · large tap targets and no clipping at narrow widths', async ({ page }, info) => {
    const offline = await open(page, 'components-' + story, info.project.name === 'phone')
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 })
      for (const size of [16, 32]) {
        const problems = await page.evaluate((px) => {
          document.documentElement.style.fontSize = px + 'px'
          const issues: string[] = []
          for (const element of document.querySelectorAll(
            'html,#storybook-root,#storybook-root :is(fieldset,legend,label,button,select)',
          )) {
            if (element.scrollWidth > element.clientWidth + 1)
              issues.push('overflow ' + element.tagName)
            const rect = element.getBoundingClientRect()
            if (element.matches('label,button,select') && (rect.width < 44 || rect.height < 44))
              issues.push('small ' + element.textContent)
          }
          return issues
        }, size)
        expect(problems).toEqual([])
        await expectOptionsToFit(page)
      }
    }
    await accessible(page)
    offline()
  })
}
