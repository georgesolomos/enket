import { expect, test } from '@playwright/test'
import { accessible, open } from './fixture.ts'

const component = 'components-battery-preferences--'
test('Customise a routine, keep membership and control separate, then reset', async ({
  page,
}, info) => {
  const offline = await open(page, component + 'collapsed')
  const toggle = page.getByRole('button', { name: /Customise preferences/ })
  const grid = page.getByRole('group', { name: 'Grid charging' })
  const sales = page.getByRole('switch', { name: 'Sell spare stored solar' })
  const programme = page.getByRole('combobox', { name: /virtual power plant/ })
  const control = page.getByRole('combobox', { name: /retailer control/ })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(grid).toBeHidden()
  if (info.project.use.hasTouch) await toggle.tap()
  else await toggle.press('Enter')
  const normal = grid.getByRole('radio', { name: 'When worthwhile' })
  await expect(normal).toBeChecked()
  await expect(page.getByRole('button', { name: 'Reset to defaults' })).toHaveText(
    'Reset to defaults',
  )
  await normal.press('ArrowLeft')
  await expect(grid.getByRole('radio', { name: 'Free hours only' })).toBeFocused()
  await expect(grid).toHaveAccessibleDescription(/Skip paid top-ups/)
  await expect(grid.locator('label:has(:focus-visible)')).toHaveCSS('outline-style', 'solid')
  await expect(sales).toBeChecked()
  await sales.press('Space')
  await expect(sales).toHaveAccessibleDescription(/export directly/)
  await programme.selectOption('allow')
  await expect(control).toHaveValue('ask')
  await control.selectOption('decline')
  const feedback = page.getByRole('status')
  await expect(feedback).toContainText('require retailer control')
  await programme.selectOption('decline')
  await expect(feedback).toContainText('either commitment')
  await control.selectOption('ask')
  await expect(feedback).toContainText('join a VPP')
  await programme.selectOption('allow')
  await control.selectOption('decline')
  await toggle.press('Space')
  await expect(toggle).toContainText('Edited')
  await toggle.press('Space')
  await expect(programme).toHaveValue('allow')
  await expect(control).toHaveValue('decline')
  await expect(sales).not.toBeChecked()
  await accessible(page)
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect(normal).toBeChecked()
  await expect(sales).toBeChecked()
  await expect(programme).toHaveValue('ask')
  await expect(control).toHaveValue('ask')
  await toggle.press('Space')
  await expect(toggle).not.toContainText('Edited')
  offline()
})

test('Winter · skip paid charging on Balanced without losing the current plan or free house use', async ({
  page,
}, info) => {
  const offline = await open(page, 'plan-comparison--winter')
  await page.getByRole('button', { name: 'Add my current plan' }).click()
  await page.getByRole('combobox').selectOption({ label: 'example' })
  await page.getByRole('button', { name: /Use Steady/ }).click()
  const summary = page.getByRole('region', { name: 'Plan picks and charging' })
  const savings = page.getByRole('region', { name: 'Estimated savings' })
  await expect(savings).toContainText('$103.89 less a year')
  await page.getByRole('button', { name: 'Timed', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Details for Timed' })
  await panel.getByRole('button', { name: 'Calculations' }).click()
  await expect(panel).toContainText('Two timers')
  await page.getByRole('button', { name: 'Customise preferences' }).click()
  await expect(page.getByRole('switch')).toHaveCount(0)
  const free = page.getByRole('radio', { name: 'Free hours only' })
  if (info.project.use.hasTouch) await free.tap()
  else await free.press('Space')
  await expect(page.getByRole('radio', { name: 'Balanced' })).toBeChecked()
  await expect(summary).toContainText('Steady $5.13/day')
  await expect(summary).toContainText('5.2 kWh')
  await expect(summary).not.toContainText(/second timer|Paid top-up/)
  await expect(savings).toContainText('$18.08 more a year')
  await expect(panel).toContainText('$1,334.24')
  await expect(panel).not.toContainText(/Two timers|Paid top-up/)
  await free.press('ArrowLeft')
  await expect(summary).toContainText('Buy 8 kWh in the evening')
  await expect(summary.getByLabel('Charging instructions')).toHaveCount(0)
  await expect(panel).toContainText('18.8 kWh of 24 kWh shared')
  await expect(panel).not.toContainText(/Free refill|Midday timer/)
  await expect(savings).toContainText('$281.21 more a year')
  await expect(page.getByRole('main')).toContainText('battery stays idle')
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect(panel).toContainText('Two timers')
  await expect(savings).toContainText('$103.89 less a year')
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
  const sales = page.getByRole('switch')
  const active = page.getByRole('radio', { name: 'Maximise earnings' })
  await active.press('Space')
  await page.getByRole('button', { name: 'Customise preferences' }).click()
  await page.getByRole('radio', { name: 'Free hours only' }).check()
  await expect(boost).toContainText('$209.64 less')
  await expect(boost).toContainText('15 kWh/day from battery')
  await expect(page.getByRole('note')).toContainText('26¢')
  const never = page.getByRole('radio', { name: 'Never' })
  await never.check()
  await expect(annual.getByRole('definition')).toHaveText(['$296.19 cost', '$884.99 cost'])
  await expect(boost).toContainText('$17.92 less')
  await sales.press('Space')
  await expect(annual).toHaveCount(0)
  await expect(boost).toContainText('Evening sales are off')
  await expect(boost).toContainText('Direct solar exports')
  await expect(page.getByRole('note')).toHaveCount(0)
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(sales).toHaveCount(0)
  await expect(page.getByText(/Set and forget skips battery sales/)).toBeVisible()
  await active.press('Space')
  await expect(never).toBeChecked()
  await expect(sales).not.toBeChecked()
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect(active).toBeChecked()
  await expect(boost.getByRole('button', { name: 'Shortlist Evening Boost' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(boost).toContainText('$209.64 less')
  await accessible(page)
  offline()
})

for (const story of [
  'solar-and-battery',
  'set-and-forget',
  'free-hours-only',
  'direct-exports-only',
  'keep-control',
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
