import { test, expect } from './fixture.ts'
import type { Page } from '@playwright/test'
import axe from 'axe-core'

async function accessibility(page: Page) {
  const violations = await page.evaluate(async () => {
    const result = await axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    })
    return result.violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)])
  })
  expect(violations).toEqual([])
}
test('Keyboard and accessibility tree · labels, editor, status and focus after removal', async ({
  home,
  page,
}) => {
  await page.evaluate(axe.source)
  await accessibility(page)
  await home.visit(true, true)
  await expect(page.locator('#status')).toHaveText(/Updated. 9 plans/)
  await home.button('Discounts').press('Enter')
  await expect(page.getByLabel('Direct debit')).toBeFocused()
  await home.expand('DISCOUNT1@EME')
  await accessibility(page)
  await home.button('Add my current plan').press('Enter')
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Current plan')
  await accessibility(page)
  await page.keyboard.press('Escape')
  await expect(home.button('Add my current plan')).toBeFocused()
  await home.pin('BASE1@EME')
  await home.button('Remove current').press('Enter')
  await expect(page.getByRole('heading', { name: '9 alternatives' })).toBeFocused()
})
async function fits(page: Page) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise<void>((done) =>
      requestAnimationFrame(() => requestAnimationFrame(() => done())),
    )
    const items = document.querySelectorAll(
      'main, article, form, button, label, .band, .bars, summary, dialog[open]',
    )
    return [...items]
      .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
      .map((el) => [
        el.tagName,
        el.textContent?.trim().slice(0, 24),
        el.scrollWidth - el.clientWidth,
      ])
  })
  expect(overflow).toEqual([])
}
test('Legible labels, local bands and rate editor fit narrow and wide layouts', async ({
  home,
  page,
}, info) => {
  const widths = info.project.name === 'phone' ? [320, 390] : [768, 791, 1024, 1280]
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 })
    await fits(page)
    await home.visit(true, true)
    await home.expand('DISCOUNT1@EME')
    const plan = home.plan('DISCOUNT1@EME')
    await expect(plan.getByText(/First 2 kWh\/day/).first()).toContainText('then $0.10/kWh')
    const rails = await plan
      .locator('.band .rail')
      .evaluateAll((items) => items.map((el) => el.getBoundingClientRect().x))
    expect(rails.length).toBeGreaterThan(5)
    expect(Math.max(...rails) - Math.min(...rails)).toBeLessThanOrEqual(1)
    await home.button('Edit assumptions').click()
    await fits(page)
    await home.button('Add my current plan').click()
    await page.getByText('Enter or edit rates').click()
    await fits(page)
    await page.keyboard.press('Escape')
    await home.button('Start over').click()
    await expect(page.getByLabel('Postcode')).toHaveValue('')
  }
})
