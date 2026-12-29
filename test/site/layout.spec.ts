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
test('Offline bill · preview local prices, reject overlaps and round-trip both files', async ({
  page,
  home,
  net,
}, info) => {
  await home.visit(true, false)
  await home.button('Add my current plan').click()
  net.offline = true
  await page.getByText('Enter or edit rates').click()
  await page.getByLabel('Daily supply ($/day)').fill('1')
  await page.getByLabel('Ordinary imports ($/kWh)').fill('0.30')
  await page.getByLabel('Direct credit ($/kWh)').fill('0.05')
  const add = async (side: string, from: string, until: string, price: string) => {
    const button = home.button('Add time period · ' + side)
    if (info.project.use.hasTouch) await button.tap()
    else await button.press('Enter')
    const group = page.locator('#manual fieldset').last()
    await expect(group.getByLabel('From')).toBeFocused()
    await group.getByLabel('From').fill(from)
    await group.getByLabel('Until').fill(until)
    await group.getByLabel('Rate ($/kWh)', { exact: true }).fill(price)
    return group
  }
  const buy = await add('Buy', '16:00', '21:00', '0.55')
  await buy.getByLabel('Days').selectOption('weekdays')
  await add('Buy', '20:00', '04:00', '0.15')
  await expect(page.locator('#buy1')).toContainText('Ends the next day')
  await home.button('Use household rates').click()
  await expect(page.locator('#buy1-error')).toContainText('overlap')
  await home.button('Remove Buy period 2').click()
  await add('Sell', '18:00', '21:00', '0.25')
  const preview = page.locator('#price-preview')
  await expect(preview).toContainText('16:00–21:00 · 55¢')
  await page.getByLabel('Preview local day').selectOption({ label: 'Saturday' })
  await expect(preview).toContainText('18:00–21:00 · 25¢')
  await expect(preview).not.toContainText('55¢')
  await page.evaluate(axe.source)
  await accessibility(page)
  await page.setViewportSize({ width: 320, height: 844 })
  await page.evaluate(() => (document.documentElement.style.fontSize = '32px'))
  await fits(page)
  await page.evaluate(() => (document.documentElement.style.fontSize = '16px'))
  await home.button('Use household rates').click()
  await expect(page.getByText('Buy · Weekdays', { exact: false })).toBeVisible()
  const profile = await home.save('profile')
  const result = await home.save('results')
  for (const file of [profile, result]) {
    const data = JSON.parse(file)
    expect(data.query.manual.periods.sell[0].price).toBe('0.25')
    await home.button('Remove current').click()
    await expect(home.button('Add my current plan')).toBeVisible()
    await home.load(file)
    await expect(page.getByText('Buy · Weekdays', { exact: false })).toBeVisible()
  }
  await home.button('Change current plan').click()
  await page.getByText('Enter or edit rates').click()
  await home.button('Remove Sell period 1').click()
  await home.button('Cancel').click()
  await expect(page.getByText('Sell · Every day', { exact: false })).toBeVisible()
})
