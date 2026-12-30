import { expect, test } from '@playwright/test'
import { accessible, open } from './fixture.ts'

const component = 'components-battery-preferences--'
test('Edit a preset and use one answer about remote control, including VPPs', async ({
  page,
}, info) => {
  const offline = await open(page, component + 'collapsed')
  const toggle = page.getByRole('button', { name: /Customise preferences/ })
  const grid = page.getByRole('group', { name: 'Grid charging' })
  const sales = page.getByRole('slider', { name: 'Spare stored solar to sell' })
  const control = page.getByRole('group', { name: 'Let a provider control my battery' })
  const no = control.getByRole('radio', { name: 'No', exact: true })
  const unsure = control.getByRole('radio', { name: 'Unsure' })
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
  await expect(unsure).toBeChecked()
  await expect(control).toHaveAccessibleDescription(/virtual power plant/)
  await control.getByRole('radio', { name: 'Willing' }).check()
  await expect(page.getByRole('status')).toContainText('with and without remote control')
  await no.check()
  await expect(page.getByRole('status')).toContainText('control or VPP membership')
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
  await expect(toggle).toContainText('Edited')
  await balanced.press('Space')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await custom.press('Space')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(sales).toHaveValue('1')
  await expect(no).toBeChecked()
  await accessible(page)
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect(normal).toBeChecked()
  await expect(balanced).toBeChecked()
  await expect(sales).toHaveValue('50')
  await expect(unsure).toBeChecked()
  await toggle.press('Space')
  await expect(toggle).not.toContainText('Edited')
  await custom.press('Space')
  await expect(sales).toHaveValue('50')
  offline()
})

test('Edit Set and forget directly without inheriting a hidden sales veto', async ({ page }) => {
  const offline = await open(page, 'plan-comparison--against-current')
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await page.getByRole('button', { name: 'Customise preferences' }).click()
  const sales = page.getByRole('slider')
  await expect(sales).toHaveValue('0')
  await expect(page.getByRole('radio', { name: 'Free hours only' })).toBeChecked()
  await sales.press('End')
  await expect(sales).toBeFocused()
  await expect(page.getByRole('radio', { name: 'Custom' })).toBeChecked()
  await expect(page.getByRole('region', { name: 'Estimated savings' })).toContainText(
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
  await expect(page.getByRole('slider')).toHaveCount(0)
  const free = page.getByRole('radio', { name: 'Free hours only' })
  if (info.project.use.hasTouch) await free.tap()
  else await free.press('Space')
  await expect(page.getByRole('radio', { name: 'Custom' })).toBeChecked()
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
  const sales = page.getByRole('slider')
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
