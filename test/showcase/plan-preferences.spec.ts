import { expect, test, type Page } from '@playwright/test'
import { accessible, open, textSizes } from './fixture.ts'

const component = 'components-plan-preferences--'
const toggle = (page: Page) => page.getByRole('button', { name: 'Plan preferences', exact: true })
const payment = (page: Page) => page.getByRole('checkbox', { name: 'Pay on time' })
const debit = (page: Page) => page.getByRole('checkbox', { name: 'Use direct debit' })
const control = (page: Page) =>
  page.getByRole('group', { name: 'Include remote battery control e.g. VPPs', exact: true })
const yes = (page: Page) => control(page).getByRole('radio', { name: 'Yes' })
const no = (page: Page) => control(page).getByRole('radio', { name: 'No', exact: true })

test('One plan preference covers remote control and VPP membership independently of payment', async ({
  page,
}, info) => {
  const offline = await open(page, component + 'collapsed')
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('.summary')).toContainText('Include remote control plans')
  await expect(page.locator('.summary')).toContainText('Pay on time')
  if (info.project.use.hasTouch) await toggle(page).tap()
  else await toggle(page).press('Enter')
  await expect(yes(page)).toBeChecked()
  await expect(control(page)).toHaveAccessibleDescription(/virtual power plant/)
  await expect(payment(page)).toBeChecked()
  await expect(debit(page)).toBeChecked()
  await expect(control(page).getByRole('radio')).toHaveCount(2)
  await expect(page.getByRole('status')).toContainText(
    'You decide separately whether to let a provider control your battery.',
  )
  if (info.project.use.hasTouch) await no(page).tap()
  else await yes(page).press('ArrowRight')
  await expect(no(page)).toBeChecked()
  await expect(page.getByRole('status')).toContainText('control or VPP membership')
  await payment(page).press('Space')
  await expect(payment(page)).toBeFocused()
  await expect(debit(page)).toBeChecked()
  await toggle(page).press('Space')
  await expect(page.locator('.summary')).toContainText('No remote control')
  await expect(page.locator('.summary')).toContainText('No payment discount')
  await toggle(page).press('Space')
  await expect(payment(page)).not.toBeChecked()
  await page.getByRole('button', { name: 'Reset plan preferences' }).click()
  await expect(yes(page)).toBeChecked()
  await expect(payment(page)).toBeChecked()
  await accessible(page)
  offline()
})

test('Direct debit reverses a close comparison without changing the listed prices', async ({
  page,
}, info) => {
  const offline = await open(page, 'plan-comparison--payment-discounts')
  const url = page.url()
  const saving = page.getByRole('region', { name: 'Estimated savings' })
  const summary = page.getByRole('region', { name: 'Plan picks and charging' })
  const discount = page.getByRole('article', { name: 'Discount' })
  await expect(saving).toContainText('$10.81 less a year')
  await expect(summary).toContainText('Discount $139.06 per year')
  await toggle(page).click()
  await no(page).check()
  await discount.getByRole('button', { name: 'Discount', exact: true }).click()
  await discount.getByRole('button', { name: 'Calculations' }).click()
  const annual = discount.getByLabel('Yearly estimates', { exact: true })
  await expect(annual.getByRole('definition')).toHaveText(['$139.06 cost', '$372.70 cost'])
  await expect(discount).toContainText('10% off')
  await expect(discount).toContainText('both discounts together')
  await expect(discount).toContainText('30¢/kWh')
  if (info.project.use.hasTouch) await debit(page).tap()
  else await debit(page).press('Space')
  await expect(saving).toContainText('$9.89 more a year')
  await expect(saving).toContainText('Close estimate')
  await expect(summary).toContainText('Base $149.87 per year')
  await expect(annual.getByRole('definition')).toHaveText(['$159.76 cost', '$393.40 cost'])
  await expect(discount).toContainText('without direct debit')
  await expect(discount).not.toContainText('10% off')
  await payment(page).uncheck()
  await debit(page).check()
  await expect(saving).toContainText('$30.60 more a year')
  await expect(annual.getByRole('definition')).toHaveText(['$180.47 cost', '$414.11 cost'])
  await expect(discount).toContainText('No payment discount')
  await expect(discount).toContainText('30¢/kWh')
  await expect(
    discount.getByRole('row').filter({ hasText: 'Payment discount' }).getByRole('cell'),
  ).toHaveText(['$0.00', '$0.00'], { useInnerText: true })
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('Space')
  await expect(summary).toContainText('Sell 16.63 kWh')
  await expect(summary).toContainText('30¢/kWh for the first 2 kWh')
  await page.getByRole('button', { name: 'Battery preferences' }).click()
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await expect(no(page)).toBeChecked()
  await expect(payment(page)).not.toBeChecked()
  await expect(saving).toContainText('$30.60 more a year')
  await payment(page).check()
  await expect(saving).toContainText('$10.81 less a year')
  await accessible(page)
  expect(page.url()).toBe(url)
  offline()
})

test('A payment discount cannot restore a missing excess price', async ({ page }) => {
  const offline = await open(page, 'plan-comparison--payment-discounts')
  const saving = page.getByRole('region', { name: 'Estimated savings' })
  const summary = page.getByRole('region', { name: 'Plan picks and charging' })
  await toggle(page).click()
  await page.getByRole('button', { name: 'Household usage' }).click()
  await page.getByRole('slider', { name: 'Winter solar' }).fill('0')
  await page.getByRole('slider', { name: /Winter midday/ }).fill('26')
  await expect(summary).toContainText('Only yearly estimate')
  await expect(summary).toContainText('24 kWh')
  await expect(saving).toContainText('Yearly saving unavailable')
  await debit(page).uncheck()
  await expect(saving).toContainText('Yearly saving unavailable')
  await page.getByRole('button', { name: 'Reset usage' }).click()
  await expect(saving).toContainText('$9.89 more a year')
  offline()
})

test('Pricing a discounted current plan keeps payment assumptions across usage edits and shortlisting', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--payment-discounts')
  const saving = page.getByRole('region', { name: 'Estimated savings' })
  await expect(page.locator('.usage')).not.toContainText('Edited')
  await page.getByRole('button', { name: 'Change current plan' }).click()
  await page.getByRole('button', { name: /Use Discount/ }).click()
  await expect(saving).toContainText('$10.81 more a year')
  await page.getByRole('button', { name: 'Shortlist Base' }).click()
  await page.getByRole('button', { name: 'Shortlist · 1' }).click()
  await toggle(page).click()
  await debit(page).uncheck()
  await expect(saving).toContainText('$9.89 less a year')
  await page.getByRole('button', { name: 'Household usage' }).click()
  const overnight = page.getByRole('slider', { name: /Overnight/ })
  await overnight.fill('4')
  await expect(saving).toContainText('$21.37 more a year')
  await page.getByRole('button', { name: 'Reset usage' }).click()
  await expect(overnight).toHaveValue('9')
  await expect(debit(page)).not.toBeChecked()
  await expect(saving).toContainText('$9.89 less a year')
  offline()
})

for (const [story, battery, discounts] of [
  ['both', true, true],
  ['payments-only', false, true],
  ['keep-control', true, false],
  ['direct-debit-alone', true, true],
] as const) {
  test('Only relevant choices appear and fit · ' + story, async ({ page }, info) => {
    const phone = info.project.name === 'phone'
    const offline = await open(page, component + story, phone)
    await expect(control(page)).toHaveCount(Number(battery))
    await expect(payment(page)).toHaveCount(Number(discounts))
    await expect(debit(page)).toHaveCount(Number(discounts))
    await accessible(page)
    for (const width of [320, 390, 768, 1100]) {
      await page.setViewportSize({ width, height: 844 })
      for (const size of textSizes(phone)) {
        const issues = await page.evaluate(({ px, family }) => {
          document.documentElement.style.fontSize = px + 'px'
          document.querySelector<HTMLElement>('.enket')!.style.fontFamily = family
          return [
            document.documentElement,
            ...document.querySelectorAll('.plan-preferences :is(button,div,label,fieldset,p)'),
          ]
            .filter(
              (e) =>
                e.clientWidth &&
                (e.scrollWidth > e.clientWidth + 1 ||
                  (e.matches('button,label:has(input)') && e.getBoundingClientRect().height < 44)),
            )
            .map((e) => e.outerHTML.slice(0, 90))
        }, size)
        expect(issues).toEqual([])
      }
    }
    offline()
  })
}
