import { test, expect } from './fixture.ts'
import { tiers } from './catalogue.ts'
test('Break-even · keyboard and pointer reach both sides of the full tied range', async ({
  page,
  net,
  home,
}) => {
  net.files = await tiers()
  await home.visit(true, true)
  await home.choose('First plan', 'Day A')
  await home.choose('Second plan', 'Day B')
  await home.button('Compare pair').click()
  await expect(page.locator('#comparison')).toBeFocused()
  const chart = page.locator('.chart')
  await expect(chart.getByText('Tie at 1–2 kWh').first()).toContainText('Day A leads below')
  const slider = page.getByRole('slider', { name: 'summer offer per day (kWh)' })
  await slider.press('Home')
  await expect(slider).toHaveAttribute('aria-valuetext', '0 kWh · Day A leads')
  await slider.press('End')
  await expect(slider).toHaveAttribute('aria-valuetext', '15.36 kWh · Day B leads')
  await slider.press('Home')
  for (let i = 0; i < 9; i++) await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuetext', /Tie$/)
  const box = await slider.boundingBox()
  await slider.click({ position: { x: box!.width * 0.7, y: box!.height / 2 } })
  await expect(slider).toHaveAttribute('aria-valuetext', /Day B leads/)
  await home.button('Edit assumptions').click()
  await home.edit('Reserve floor (kWh)', '32')
  await expect(chart).toContainText('No spare stored solar')
})
test('Edit compatible rates · prefill an ordinary price but never a complex free tier', async ({
  home,
  page,
  net,
}) => {
  net.files = await tiers()
  await home.visit(false, false)
  await home.pin('Flat')
  await home.button('Change current plan').click()
  await page.getByText('Enter or edit rates').click()
  await expect(page.getByLabel('Ordinary imports ($/kWh)')).toHaveValue('0.30')
  await expect(page.getByLabel('Rate ($/kWh)', { exact: true })).toHaveValue('0.40')
  await home.button('Cancel').click()
  await home.plan('Day A').getByText('Use as current').click()
  await expect(page.getByRole('article').first()).toHaveAccessibleName('Day A')
  await home.button('Change current plan').click()
  await page.getByText('Enter or edit rates').click()
  await expect(page.getByLabel('Ordinary imports ($/kWh)')).toHaveValue('')
})
