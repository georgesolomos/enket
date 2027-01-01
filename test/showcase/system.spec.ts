import { expect, test, type Page } from '@playwright/test'
import { accessible, open } from './fixture.ts'

const component = 'components-system-settings--'
const toggle = (page: Page) => page.getByRole('button', { name: 'System settings' })
const minimum = (page: Page) => page.getByRole('slider', { name: 'Minimum battery charge' })
const power = (page: Page, name: string) => page.getByRole('spinbutton', { name: name + ' in kW' })

test('Resizing keeps the minimum percentage, including a deliberate zero', async ({ page }) => {
  const offline = await open(page, component + 'resize')
  const size = page.getByRole('combobox', { name: 'Usable battery' })
  const charge = minimum(page)
  await expect(charge).toHaveAttribute('aria-valuetext', '10%, 3.2 kWh of 32 kWh')
  await charge.fill('20')
  await expect(charge).toHaveAttribute('aria-valuetext', '20%, 6.4 kWh of 32 kWh')
  await size.selectOption({ label: '13.5 kWh' })
  await expect(charge).toHaveAttribute('aria-valuetext', '20%, 2.7 kWh of 13.5 kWh')
  await charge.fill('11')
  await expect(charge).toHaveAttribute('aria-valuetext', '11%, 1.49 kWh of 13.5 kWh')
  await expect(page.getByText('1.49 kWh of 13.5 kWh')).toBeVisible()
  await charge.fill('20')
  await size.selectOption({ label: '32 kWh' })
  await expect(charge).toHaveValue('20')
  await charge.press('Home')
  await size.selectOption({ label: '9.5 kWh' })
  await expect(charge).toHaveAttribute('aria-valuetext', '0%, 0 kWh of 9.5 kWh')
  await charge.press('End')
  await expect(page.getByText(/battery stays idle/)).toBeVisible()
  await page.getByRole('button', { name: 'Reset settings' }).click()
  await expect(charge).toHaveAttribute('aria-valuetext', '10%, 0.95 kWh of 9.5 kWh')
  offline()
})

test('The closed panel distinguishes a zero limit, a blank and an invalid edit', async ({
  page,
}, info) => {
  const offline = await open(page, component + 'collapsed')
  const header = page.locator('.system .header')
  await expect(header).toContainText('10% minimum (3.2 kWh)')
  if (info.project.use.hasTouch) await toggle(page).tap()
  else await toggle(page).press('Space')
  const grid = power(page, 'Grid import')
  await expect(grid).toHaveValue('')
  for (const name of ['Grid export', 'Inverter'])
    await expect(power(page, name)).toHaveAttribute('placeholder', '10')
  await minimum(page).press('ArrowRight')
  await expect(minimum(page)).toBeFocused()
  await grid.fill('6.25')
  await grid.fill('6.251')
  await expect(grid).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('alert')).toContainText('Still using 6.25 kW')
  await accessible(page)
  await toggle(page).press('Enter')
  await expect(header).toContainText('Check grid import')
  await toggle(page).click()
  await grid.fill('0')
  await power(page, 'Grid export').fill('0')
  await power(page, 'Inverter').fill('5')
  await toggle(page).click()
  for (const text of [
    '11% minimum (3.52 kWh)',
    'Grid import 0 kW',
    'Grid export 0 kW',
    'Inverter 5 kW',
  ])
    await expect(header).toContainText(text)
  await toggle(page).click()
  await grid.fill('101')
  await page.getByRole('button', { name: 'Reset settings' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(grid).toHaveValue('')
  await expect(minimum(page)).toHaveValue('10')
  await toggle(page).click()
  await expect(header).not.toContainText(/Grid|Inverter/)
  offline()
})

for (const [story, battery, solar] of [
  ['solar-and-battery', true, true],
  ['battery-only', true, false],
  ['solar-only', false, true],
  ['neither', false, false],
] as const) {
  test(
    'Only applicable limits appear and fit at double text size · ' + story,
    async ({ page }, info) => {
      const offline = await open(page, component + story, info.project.name === 'phone')
      await expect(minimum(page)).toHaveCount(Number(battery))
      await expect(power(page, 'Inverter')).toHaveCount(Number(solar || battery))
      await expect(power(page, 'Grid export')).toHaveCount(Number(solar))
      await expect(power(page, 'Grid import')).toBeVisible()
      await accessible(page)
      for (const width of [320, 390, 768, 1100]) {
        await page.setViewportSize({ width, height: 844 })
        for (const size of [16, 32]) {
          const issues = await page.evaluate((px) => {
            document.documentElement.style.fontSize = px + 'px'
            const list = [
              document.documentElement,
              ...document.querySelectorAll('.system :is(button,div,input)'),
            ]
            return list
              .filter(
                (e) =>
                  e.clientWidth &&
                  (e.scrollWidth > e.clientWidth + 1 ||
                    (e.matches('input,button') && e.getBoundingClientRect().height < 44)),
              )
              .map((e) => e.outerHTML.slice(0, 100))
          }, size)
          expect(issues).toEqual([])
        }
      }
      offline()
    },
  )
}
