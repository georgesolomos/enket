import { expect, test } from '@playwright/test'
import { accessible, open } from './fixture.ts'

const component = 'components-battery-preferences--'
test('Edit a preset and restore a custom routine', async ({ page }, info) => {
  const offline = await open(page, component + 'collapsed')
  const toggle = page.getByRole('button', { name: /^(Adjust|Close) preferences/ })
  const grid = page.getByRole('group', { name: 'Grid charging' })
  const sales = page.getByRole('slider', { name: 'Spare stored solar to sell' })
  const balanced = page.getByRole('radio', { name: 'Balanced' })
  const custom = page.getByRole('radio', { name: 'Custom' })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(grid).toBeHidden()
  if (info.project.use.hasTouch) await toggle.tap()
  else await toggle.press('Enter')
  const normal = grid.getByRole('radio', { name: 'When worthwhile' })
  await expect(normal).toBeChecked()
  await expect(page.getByRole('button', { name: 'Reset to defaults' })).toHaveText(
    'Reset to defaults',
  )
  await expect(sales).toHaveValue('50')
  await expect(balanced).toBeChecked()
  await normal.press('ArrowLeft')
  await expect(grid.getByRole('radio', { name: 'Free hours only' })).toBeFocused()
  await expect(grid).toHaveAccessibleDescription(/Skip paid top-ups/)
  await expect(grid.locator('label:has(:focus-visible)')).toHaveCSS('outline-style', 'solid')
  await expect(custom).toBeChecked()
  await sales.press('Home')
  await expect(sales).toHaveAccessibleDescription(/export directly/)
  await sales.press('ArrowRight')
  await expect(sales).toHaveValue('1')
  await toggle.press('Space')
  await expect(custom).toBeChecked()
  await expect(page.getByRole('group', { name: 'Battery preferences' })).toContainText('Up to 1%')
  if (info.project.use.hasTouch) await page.getByText('Custom', { exact: true }).tap()
  else await custom.press('Space')
  await expect(sales).toBeVisible()
  await expect(sales).toHaveValue('1')
  await toggle.press('Space')
  await balanced.press('Space')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await custom.press('Space')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(sales).toHaveValue('1')
  await accessible(page)
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect(normal).toBeChecked()
  await expect(balanced).toBeChecked()
  await expect(sales).toHaveValue('50')
  await toggle.press('Space')
  await expect(page.getByRole('group', { name: 'Battery preferences' })).toContainText('Up to 50%')
  await custom.press('Space')
  await expect(sales).toHaveValue('50')
  offline()
})

test('The battery routines example keeps both preferences below the presets while editing', async ({
  page,
}, info) => {
  const offline = await open(page, 'plan-comparison--battery-routines')
  await expect(page.getByRole('article')).toHaveCount(3)
  const picks = page.getByRole('region', { name: 'Plan picks' })
  await expect(picks).toContainText('Reward $30.26/year')
  await page.getByRole('button', { name: 'Adjust preferences' }).click()
  const routines = page.getByRole('group', { name: 'Battery routine' })
  const grid = page.getByRole('group', { name: 'Grid charging' })
  const summary = page.getByRole('group', { name: 'Battery preferences' })
  const maximise = routines.getByText('Maximise earnings')
  if (info.project.use.hasTouch) await maximise.tap()
  else await maximise.click()
  await expect(summary).toContainText('Up to 100%')
  await expect(grid.getByRole('radio', { name: 'When worthwhile' })).toBeChecked()
  await expect(page.getByRole('slider')).toHaveValue('100')
  await expect(picks).toContainText('Discount −$157.62/year')
  await expect(routines).toBeInViewport({ ratio: 1 })
  await expect(summary).toBeInViewport({ ratio: 1 })
  const positions = await Promise.all(
    [routines, summary, grid].map(async (part) => (await part.boundingBox())!.y),
  )
  expect(positions[0]!).toBeLessThan(positions[1]!)
  expect(positions[1]!).toBeLessThan(positions[2]!)
  offline()
})

test('Edit Set and forget directly without inheriting a hidden sales veto', async ({ page }) => {
  const offline = await open(page, 'plan-comparison--against-current')
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await page.getByRole('button', { name: 'Adjust preferences' }).click()
  const sales = page.getByRole('slider')
  await expect(sales).toHaveValue('0')
  await expect(page.getByRole('radio', { name: 'Free hours only' })).toBeChecked()
  await sales.press('End')
  await expect(sales).toBeFocused()
  await expect(page.getByRole('radio', { name: 'Custom' })).toBeChecked()
  await expect(page.locator('article[aria-label="Evening Boost"] .annual')).toContainText(
    '$209.64 less',
  )
  await page.getByRole('button', { name: 'Evening Boost', exact: true }).click()
  await sales.press('Home')
  // 25% of the 15.36 kWh of spare solar gives 3.84 kWh.
  for (let i = 0; i < 25; i++) await sales.press('ArrowRight')
  await expect(sales).toHaveValue('25')
  await expect(page.getByRole('article', { name: 'Evening Boost' })).toContainText(
    '3.84 kWh/day from battery',
  )
  offline()
})

test('Winter · switch from Balanced to Custom without losing the current plan or free house use', async ({
  page,
}, info) => {
  const offline = await open(page, 'plan-comparison--winter')
  await page.getByRole('button', { name: 'Add my current plan' }).click()
  await page.getByRole('combobox', { name: 'Retailer' }).selectOption({ label: 'example' })
  await page.getByRole('button', { name: /Use Steady/ }).click()
  const summary = page.getByRole('region', { name: 'Plan picks' })
  const savings = page.locator('article[aria-label="Timed"] .annual')
  await expect(savings).toContainText('$103.89 less')
  await page.getByRole('button', { name: 'Timed', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Details for Timed' })
  await panel.getByRole('button', { name: 'Calculations' }).click()
  await expect(panel).toContainText('Two timers')
  await page.getByRole('button', { name: 'Adjust preferences' }).click()
  await expect(page.getByRole('slider')).toHaveCount(0)
  const free = page.getByRole('radio', { name: 'Free hours only' })
  if (info.project.use.hasTouch) await free.tap()
  else await free.press('Space')
  await expect(page.getByRole('radio', { name: 'Custom' })).toBeChecked()
  await expect(summary).toContainText('Steady $5.13/day')
  await expect(panel).toContainText('5.2 kWh')
  await expect(summary).not.toContainText(/second timer|Paid top-up/)
  await expect(savings).toContainText('$18.08 more')
  await expect(panel).toContainText('$1,334.24')
  await expect(panel).not.toContainText(/Two timers|Paid top-up/)
  await free.press('ArrowLeft')
  await expect(panel).toContainText('Buy 8 kWh in the evening')
  await expect(panel.getByLabel('Charging instructions')).toHaveCount(0)
  await expect(panel).toContainText('18.8 kWh of 24 kWh shared')
  await expect(panel).not.toContainText(/Free refill|Midday timer/)
  await expect(savings).toContainText('$281.21 more')
  await expect(page.getByRole('main')).toContainText('battery stays idle')
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect(panel).toContainText('Two timers')
  await expect(savings).toContainText('$103.89 less')
  offline()
})

test('Solar · preserve stored sales across changes to grid charging and reprice both routines', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--against-current')
  const boost = page.getByRole('article', { name: 'Evening Boost' })
  await page.getByRole('button', { name: 'Shortlist Evening Boost' }).click()
  await boost.getByRole('button', { name: 'Evening Boost', exact: true }).click()
  await boost.getByRole('button', { name: 'Calculations' }).click()
  const annual = boost.getByLabel('Yearly estimates', { exact: true })
  const sales = page.getByRole('slider')
  const active = page.getByRole('radio', { name: 'Maximise earnings' })
  await active.press('Space')
  await page.getByRole('button', { name: 'Adjust preferences' }).click()
  await page.getByRole('radio', { name: 'Free hours only' }).check()
  await expect(boost).toContainText('$209.64 less')
  await expect(boost).toContainText('15 kWh/day from battery')
  await expect(page.getByRole('note')).toHaveCount(0)
  await expect(boost).toContainText('Summer · Sell 15 kWh')
  const never = page.getByRole('radio', { name: 'Never' })
  await never.check()
  await expect(annual.getByRole('definition')).toHaveText(['$296.19 cost', '$884.99 cost'])
  await expect(boost).toContainText('$17.92 less')
  await sales.press('Home')
  await expect(annual).toHaveCount(0)
  await expect(boost).toContainText('Evening sales are off')
  await expect(boost).toContainText('Direct solar exports')
  await expect(page.getByRole('note')).toHaveCount(0)
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(sales).toHaveValue('0')
  await expect(page.getByRole('radio', { name: 'Free hours only' })).toBeChecked()
  await active.press('Space')
  await expect(page.getByRole('radio', { name: 'When worthwhile' })).toBeChecked()
  await expect(sales).toHaveValue('100')
  await expect(boost).toContainText('$209.64 less')
  await page.getByRole('radio', { name: 'Custom' }).press('Space')
  await expect(never).toBeChecked()
  await expect(sales).toHaveValue('0')
  await expect(boost).toContainText('Evening sales are off')
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect(page.getByRole('radio', { name: 'Balanced' })).toBeChecked()
  await expect(boost.getByRole('button', { name: 'Shortlist Evening Boost' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(boost).toContainText('$77.69 more')
  await accessible(page)
  offline()
})

for (const story of [
  'solar-and-battery',
  'custom',
  'set-and-forget',
  'free-hours-only',
  'direct-exports-only',
  'no-charging-source',
  'battery-only',
]) {
  test('Preferences fit with enlarged type · ' + story, async ({ page }, info) => {
    const offline = await open(page, component + story, info.project.name === 'phone')
    await expect(page.getByRole('group', { name: 'Grid charging' })).toBeVisible()
    await accessible(page)
    for (const width of [320, 390, 480, 900]) {
      await page.setViewportSize({ width, height: 844 })
      for (const size of [16, 32]) {
        const issues = await page.evaluate((px) => {
          document.documentElement.style.fontSize = px + 'px'
          return [
            document.documentElement,
            ...document.querySelectorAll('.preferences :is(div,button,label,select,fieldset,p)'),
          ]
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.tagName)
        }, size)
        expect(issues).toEqual([])
      }
    }
    offline()
  })
}
