import { expect, test, type Page } from '@playwright/test'
import { accessible, open, textSizes } from './fixture.ts'

const component = 'components-household-settings--'
const toggle = (page: Page) => page.getByRole('button', { name: /^Household settings/ })
const payment = (page: Page) => page.getByRole('checkbox', { name: 'Pay on time' })
const debit = (page: Page) => page.getByRole('checkbox', { name: 'Use direct debit' })
test('Payment choices stay separate from the household usage reset', async ({ page }, info) => {
  const offline = await open(page, component + 'payment-discounts')
  await expect(payment(page)).toBeChecked()
  await expect(debit(page)).toBeChecked()
  if (info.project.use.hasTouch) await payment(page).tap()
  else await payment(page).press('Space')
  await expect(page.getByRole('status').filter({ hasText: 'on-time payment' })).toContainText(
    'on-time payment',
  )
  await expect(debit(page)).toBeChecked()
  await toggle(page).click()
  await expect(page.locator('.totals')).toContainText('No payment discount')
  await toggle(page).click()
  await page.getByRole('button', { name: 'Reset usage' }).click()
  await expect(payment(page)).not.toBeChecked()
  await expect(debit(page)).toBeChecked()
  await accessible(page)
  offline()
})

test('Direct debit reverses a close comparison without changing the listed prices', async ({
  page,
}, info) => {
  const offline = await open(page, 'plan-comparison--payment-discounts')
  const url = page.url()
  const saving = page.locator('article[aria-label="Discount"] .annual')
  const summary = page.getByRole('region', { name: 'Plan picks' })
  const discount = page.getByRole('article', { name: 'Discount' })
  await expect(saving).toContainText('$10.81 less')
  await expect(summary).toContainText('Discount $139.06/year')
  await toggle(page).click()
  await discount.getByRole('button', { name: 'Discount', exact: true }).click()
  await discount.getByRole('button', { name: 'Calculations' }).click()
  const annual = discount.getByLabel('Yearly estimates', { exact: true })
  await expect(annual.getByRole('definition')).toHaveText(['$139.06 cost', '$372.70 cost'])
  await expect(discount).toContainText('10% off')
  await expect(discount).toContainText('both discounts together')
  await expect(discount).toContainText('30¢/kWh')
  if (info.project.use.hasTouch) await debit(page).tap()
  else await debit(page).press('Space')
  await expect(saving).toContainText('$9.89 more')
  await expect(saving).toContainText('Close estimate')
  await expect(summary).toContainText('Base $149.87/year')
  await expect(annual.getByRole('definition')).toHaveText(['$159.76 cost', '$393.40 cost'])
  await expect(discount).toContainText('without direct debit')
  await expect(discount).not.toContainText('10% off')
  await payment(page).uncheck()
  await debit(page).check()
  await expect(saving).toContainText('$30.60 more')
  await expect(annual.getByRole('definition')).toHaveText(['$180.47 cost', '$414.11 cost'])
  await expect(discount).toContainText('No payment discount')
  await expect(discount).toContainText('30¢/kWh')
  await expect(
    discount.getByRole('row').filter({ hasText: 'Payment discount' }).getByRole('cell'),
  ).toHaveText(['$0.00', '$0.00'], { useInnerText: true })
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('Space')
  await expect(discount).toContainText('Sell 16.63 kWh')
  await expect(discount).toContainText('30¢/kWh for the first 2 kWh')
  await page.getByRole('button', { name: 'Adjust preferences' }).click()
  await page.getByRole('button', { name: 'Reset to defaults' }).click()
  await toggle(page).click()
  await expect(payment(page)).not.toBeChecked()
  await expect(saving).toContainText('$30.60 more')
  await payment(page).check()
  await expect(saving).toContainText('$10.81 less')
  await accessible(page)
  expect(page.url()).toBe(url)
  offline()
})

test('A payment discount cannot restore a missing excess price', async ({ page }) => {
  const offline = await open(page, 'plan-comparison--payment-discounts')
  const saving = page.locator('article[aria-label="Discount"] .annual')
  const summary = page.getByRole('region', { name: 'Plan picks' })
  await toggle(page).click()
  await page.getByRole('slider', { name: 'Winter solar' }).fill('0')
  await page.getByRole('slider', { name: /Winter consumption/ }).fill('50')
  await expect(summary).toContainText('Only yearly estimate')
  await page.getByRole('button', { name: 'Base', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Base' })).toContainText('24 kWh')
  await expect(summary).toContainText('Yearly saving unavailable')
  await debit(page).uncheck()
  await expect(summary).toContainText('Yearly saving unavailable')
  await page.getByRole('button', { name: 'Reset usage' }).click()
  await expect(saving).toContainText('$9.89 more')
  offline()
})

test('Pricing a discounted current plan keeps payment assumptions across usage edits and shortlisting', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--payment-discounts')
  const saving = page.locator('article[aria-label="Base"] .annual')
  await expect(page.locator('.usage')).not.toContainText('Edited')
  await page.getByRole('button', { name: 'Change current plan' }).click()
  await page.getByRole('button', { name: /Use Discount/ }).click()
  await expect(saving).toContainText('$10.81 more')
  await page.getByRole('button', { name: 'Shortlist Base' }).click()
  await page.getByRole('button', { name: 'Shortlist · 1' }).click()
  await toggle(page).click()
  await debit(page).uncheck()
  await expect(saving).toContainText('$9.89 less')
  const winter = page.getByRole('slider', { name: /Winter consumption/ })
  await winter.fill('25')
  await expect(saving).toContainText('$29.66 more')
  await page.getByRole('button', { name: 'Reset usage' }).click()
  await expect(winter).toHaveValue('35.8')
  await expect(debit(page)).not.toBeChecked()
  await expect(saving).toContainText('$9.89 less')
  offline()
})

for (const [story, discounts] of [
  ['payment-discounts', true],
  ['payments-without-solar', true],
  ['solar-and-battery', false],
  ['direct-debit-alone', true],
] as const) {
  test('Only relevant choices appear and fit · ' + story, async ({ page }, info) => {
    const phone = info.project.name === 'phone'
    const offline = await open(page, component + story, phone)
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
            ...document.querySelectorAll('.usage :is(button,div,label,fieldset,p)'),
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
