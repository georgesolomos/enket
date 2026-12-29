import { expect, test } from '@playwright/test'
import { accessible, open } from './fixture.ts'

test('Different picks · name the winter plan beside its timer and the summer plan beside its condition', async ({
  page,
}) => {
  const offline = await open(page, 'components-routine-summary--different-winter-pick')
  const region = page.getByRole('region', { name: 'Plan picks and charging' })
  await expect(region).toHaveAttribute('aria-live', 'polite')
  await expect(region).toHaveAttribute('aria-atomic', 'true')
  await expect(region.getByRole('term')).toHaveText(['Annual pick', 'Summer pick', 'Winter pick'])
  const picks = region.getByRole('definition')
  await expect(picks.nth(0)).toContainText('Evening Boost −$352.18 per year')
  await expect(picks.nth(1)).toContainText('Evening Boost −$3.44/day')
  await expect(picks.nth(1)).toContainText('Sell 15 kWh')
  await expect(picks.nth(2)).toContainText('Sun Saver $1.10/day')
  await expect(region.getByLabel('Charging instructions')).toContainText(
    'Winter charging with Sun Saver · Charge 9.9 kWh at 11:00–15:00',
  )
  await expect(region.getByRole('note')).toContainText(
    'Does Evening Boost pay 26¢/kWh for the first 15 kWh of stored solar?',
  )
  await accessible(page)
  offline()
})

test('Disputed timer · show physical room and a question without a pick or charging instruction', async ({
  page,
}) => {
  const offline = await open(page, 'components-routine-summary--disputed-timer')
  const summary = page.getByRole('region', { name: 'Winter routine' })
  await expect(summary).toContainText('12 June 2027')
  await expect(summary).toContainText('Wait before setting a timer.')
  await expect(summary).toContainText('11:00–14:00')
  await expect(summary).toContainText('13.3 kWh')
  await expect(summary).toContainText('No confirmed free allowance.')
  await expect(summary).not.toContainText(/pick|\$|¢/i)
  await expect(page.getByLabel('Charging instructions')).toHaveCount(0)
  await expect(summary.getByRole('note')).toContainText('price per kWh')
  await accessible(page)
  offline()
})

for (const story of ['winter-timers', 'midday-only', 'no-scheduled-sale']) {
  test(
    story + ' · shared allowance stays with charging without a generic warning',
    async ({ page }) => {
      const offline = await open(page, 'components-routine-summary--' + story)
      const summary = page.getByRole('region', { name: 'Plan picks and charging' })
      await expect(summary.getByLabel('Charging instructions')).toContainText(
        'of the shared 24 kWh',
      )
      await expect(summary).not.toContainText(/check first|ask your retailer/i)
      await expect(summary.getByRole('note')).toHaveCount(0)
      offline()
    },
  )
}

for (const [story, text] of [
  [
    'paid-top-up',
    'Winter charging with Timed · Charge 5.2 kWh at 11:00–15:00. Paid top-up 3.66 kWh at 04:00–06:00.',
  ],
  [
    'midday-only',
    'Winter charging with Steady · Charge 5.2 kWh at 11:00–15:00. Buy the remaining 3.31 kWh at 16:00\u2060–\u206020:00.',
  ],
  [
    'solar-first',
    'Winter charging with Sun Saver · Charge 9.9 kWh at 11:00–15:00. Keep it for tonight.',
  ],
] as const) {
  test('Charging instructions · ' + story, async ({ page }) => {
    const offline = await open(page, 'components-charging-instructions--' + story)
    const charging = page.getByLabel('Charging instructions')
    await expect(charging).toContainText(text)
    const homeUse = story === 'solar-first' ? '5.2 kWh' : '18.8 kWh'
    await expect(charging).toContainText('Your home uses ' + homeUse + ' of the shared 24 kWh.')
    await accessible(page)
    offline()
  })
}

for (const [story, question] of [
  ['stored-solar', 'Does Evening Boost pay 26¢/kWh for the first 15 kWh of stored solar?'],
  ['disputed-price', 'price per kWh and the daily limit.'],
] as const) {
  test('Retailer check · ' + story, async ({ page }) => {
    const offline = await open(page, 'components-retailer-check--' + story)
    const check = page.getByRole('note', { name: 'Retailer check' })
    await expect(check).toContainText('Check first')
    await expect(check).toContainText(question)
    await accessible(page)
    offline()
  })
}

for (const story of ['winter-timers', 'different-winter-pick', 'disputed-timer']) {
  test(story + ' · readable at phone width and double text size', async ({ page }, info) => {
    const offline = await open(
      page,
      'components-routine-summary--' + story,
      info.project.name === 'phone',
    )
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      for (const size of [16, 32]) {
        const clipped = await page.getByRole('region').evaluate((region, px) => {
          document.documentElement.style.fontSize = px + 'px'
          return [
            document.documentElement,
            region,
            ...region.querySelectorAll('dl,dt,dd,p,aside,strong,span,b'),
          ]
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.tagName)
        }, size)
        expect(clipped).toEqual([])
      }
    }
    await accessible(page)
    offline()
  })
}
