import { expect, test, type Page } from '@playwright/test'
import { accessible, open } from './fixture.ts'

const component = 'components-household-settings--'
const usage = (page: Page) => page.getByRole('button', { name: 'Household settings' })
const picks = (page: Page) => page.getByRole('region', { name: 'Plan picks' })
const savings = (page: Page) =>
  page.locator('article[aria-label="Timed"] .annual,article[aria-label="Evening Boost"] .annual')
const reset = (page: Page) => page.getByRole('button', { name: 'Reset usage' })

test('Totals count each period once and solar can change without changing consumption', async ({
  page,
}, info) => {
  const offline = await open(page, component + 'collapsed')
  const header = page.locator('.usage .header')
  await expect(header).toContainText('Summer 16 kWh/day')
  await expect(header).toContainText('Winter 30.8 kWh/day')
  await expect(page.getByRole('slider')).toHaveCount(0)
  if (info.project.use.hasTouch) await usage(page).tap()
  else await usage(page).press('Space')
  const summer = page.getByRole('slider', { name: 'Summer solar' })
  const winter = page.getByRole('slider', { name: 'Winter solar' })
  await expect(summer).toHaveAttribute('aria-valuetext', '60 kWh per day')
  await winter.press('Home')
  await expect(winter).toBeFocused()
  await expect(winter).toHaveValue('0')
  const consumption = page.getByRole('slider', { name: 'Winter consumption' })
  await expect(consumption).toHaveValue('30.8')
  await consumption.press('ArrowRight')
  const generation = page.getByRole('textbox', { name: /Summer solar/ })
  await generation.fill('47.5')
  await generation.press('Tab')
  await expect(summer).toHaveValue('47.5')
  await usage(page).press('Enter')
  await expect(header).toContainText('Summer 16 kWh/day')
  await expect(header).toContainText('Winter 30.9 kWh/day')
  await expect(header).toContainText('Edited')
  await usage(page).press('Enter')
  await expect(winter).toHaveValue('0')
  await reset(page).click()
  await expect(consumption).toHaveValue('30.8')
  await expect(winter).toHaveValue('17')
  await expect(summer).toHaveValue('60')
  await accessible(page)
  offline()
})

test('Winter use reverses the annual pick, then an unknown excess holds the price until reset', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--winter')
  await page.getByRole('button', { name: 'Add my current plan' }).click()
  await page.getByRole('combobox', { name: 'Retailer' }).selectOption({ label: 'Example' })
  await page.getByRole('button', { name: /Use Steady/ }).click()
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(savings(page)).toContainText('$18.08 more')
  await page.getByRole('button', { name: 'Timed', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Details for Timed' })
  await usage(page).click()
  await expect(page.getByRole('slider')).toHaveCount(2)
  const winter = page.getByRole('slider', { name: /Winter consumption/ })
  await winter.fill('24')
  await expect(picks(page)).toContainText('Timed $810.34/year')
  await expect(savings(page)).toContainText('$15.70 less')
  await expect(panel).toContainText('14.65 kWh of the shared 24 kWh')
  await expect(panel).toContainText('Charge 9.35 kWh')
  await expect(panel).not.toContainText('Paid top-up')
  await winter.fill('39.3')
  await expect(picks(page)).not.toContainText('Unavailable')
  await winter.press('ArrowRight')
  await expect(picks(page)).toContainText('0.05 kWh above the daily allowance')
  await expect(picks(page)).toContainText('Daily costs available')
  await expect(picks(page)).not.toContainText(/Annual pick|Winter pick|\$/)
  await expect(panel.getByRole('note')).toContainText('daily allowance')
  await expect(picks(page)).toContainText('Yearly saving unavailable')
  await expect(panel).toContainText('Excess price unknown')
  await accessible(page)
  await reset(page).click()
  await expect(page.getByRole('radio', { name: 'Set and forget' })).toBeChecked()
  await expect(savings(page)).toContainText('$18.08 more')
  await expect(panel).toContainText('Charge 5.2 kWh')
  offline()
})

test('Summer demand and summer generation reprice the same plan, reference and alternative routine', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--against-current')
  const url = page.url()
  const active = page.getByRole('radio', { name: 'Maximise earnings' })
  await active.press('Space')
  const star = page.getByRole('button', { name: 'Shortlist Evening Boost' })
  await star.click()
  await page.getByRole('button', { name: 'Evening Boost', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Details for Evening Boost' })
  await panel.getByRole('button', { name: 'Calculations' }).click()
  const annual = panel.getByLabel('Yearly estimates', { exact: true })
  await expect(savings(page)).toContainText('$209.64 less')
  await usage(page).click()
  const demand = page.getByRole('slider', { name: /Summer consumption/ })
  await demand.fill('28')
  await expect(active).toBeChecked()
  await expect(savings(page)).toContainText('$58.13 more')
  await expect(picks(page)).toContainText('Sun Saver $22.49/year')
  await expect(panel).toContainText('6.38 kWh/day from battery')
  await expect(annual.getByRole('definition')).toHaveText(['$80.62 cost', '$330.92 cost'])
  await page.getByRole('radio', { name: 'Balanced' }).press('Space')
  await expect(demand).toHaveValue('28')
  await expect(panel).toContainText('3.19 kWh/day from battery')
  await active.press('Space')
  await reset(page).click()
  await expect(savings(page)).toContainText('$209.64 less')
  const summer = page.getByRole('slider', { name: 'Summer solar' })
  await summer.fill('21')
  await expect(savings(page)).toContainText('$35.02 more')
  await expect(summer).toHaveAttribute('aria-valuetext', '21 kWh per day')
  await summer.press('Home')
  await expect(panel).toContainText('No stored solar sold')
  await expect(page.getByRole('note')).toHaveCount(0)
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  expect(page.url()).toBe(url)
  await accessible(page)
  offline()
})

for (const [story, count] of [
  ['solar-and-battery', 4],
  ['solar-only', 4],
  ['battery-only', 2],
  ['neither', 2],
  ['unknown-generation', 2],
  ['higher-winter-use', 4],
] as const) {
  test('Usage controls fit normal and doubled type · ' + story, async ({ page }, info) => {
    const offline = await open(page, component + story, info.project.name === 'phone')
    await expect(page.getByRole('slider')).toHaveCount(count)
    if (story === 'unknown-generation')
      await expect(page.getByText(/No solar estimate/)).toBeVisible()
    await accessible(page)
    for (const width of [320, 390, 768, 1100]) {
      await page.setViewportSize({ width, height: 844 })
      for (const size of [16, 32]) {
        const issues = await page.evaluate((px) => {
          document.documentElement.style.fontSize = px + 'px'
          const list = [
            document.documentElement,
            ...document.querySelectorAll('.usage :is(button,label,h3,div,input)'),
          ]
          return list
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.tagName)
        }, size)
        expect(issues).toEqual([])
      }
    }
    offline()
  })
}
