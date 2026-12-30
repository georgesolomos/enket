import { test, expect, type Locator } from '@playwright/test'
import { open, accessible } from './fixture.ts'

const prefix = 'components-plan-details--'

// At normal sizes the column headers label each figure. At high zoom the
// seasonal labels are repeated beside the values instead.
async function dailyPair(panel: Locator, name: string, summer: string, winter: string) {
  const row = panel
    .getByRole('row')
    .filter({ has: panel.page().getByRole('rowheader', { name, exact: true }) })
  await expect(row.getByRole('cell')).toHaveText([summer, winter], { useInnerText: true })
}
for (const [story, feature, fit, question] of [
  ['evening-boost', '26¢/kWh for the first 15 kWh', '7.68 kWh', null],
  ['direct-exports', 'steady credit', 'export 42.7', null],
  ['no-evening-sales', 'Direct exports earn 4¢/kWh', 'Evening sales are off', null],
  ['second-timer', 'low overnight rate', '18.8 kWh of the shared 24 kWh', null],
  ['midday-only', 'early top-up', '3.31 kWh at the evening rate', null],
  ['steady', 'Evening and overnight purchases cost the same', '3.31 kWh in the evening', null],
  [
    'retailer-control',
    'control of your battery',
    'monthly allowance is unclear',
    'monthly allowance',
  ],
  ['evening-reward', 'reward for avoiding evening purchases', 'Keeping energy for the house', null],
  ['payment-discount', 'Paying on time earns', 'includes both discounts', null],
  ['missing-credit', 'no solar feed-in price', 'cannot estimate the bill', 'when does it end'],
  ['disputed-hours', '0.12 without a unit', 'physical capacity only', 'price per kWh'],
] as const) {
  test('Plan details · ' + story, async ({ page }) => {
    const offline = await open(page, prefix + story)
    const panel = page.getByRole('region', { name: /Details for/ })
    const copy = (await panel.innerText()).replace(/\s+/g, ' ')
    const order = [
      feature,
      'For this home',
      fit,
      ...(question ? ['Ask the retailer', question] : []),
      'Hours and rates',
      'Eligibility and battery control',
      'Plan ID',
      'Reviewed',
    ]
    await expect(panel.getByRole('heading', { name: 'Ask the retailer' })).toHaveCount(
      question ? 1 : 0,
    )
    if (!question) await expect(panel).not.toContainText(/with the retailer|\?/)
    let offset = 0
    for (const text of order) {
      const next = copy.indexOf(text, offset)
      expect(next, text + ' in ' + copy).toBeGreaterThanOrEqual(offset)
      offset = next + text.length
    }
    await expect(panel.getByRole('table')).toHaveCount(0)
    await accessible(page)
    if (story === 'disputed-hours') {
      await expect(panel).toContainText('13.3 kWh')
      await expect(panel).toContainText('11:00–14:00 · Price unconfirmed')
      await expect(panel).not.toContainText(/\$|¢|Free refill|How we worked/)
    } else {
      await panel.locator('summary').press('Enter')
      await expect(panel.getByRole('table', { name: 'Average daily costs' })).toBeVisible()
      if (
        ['evening-boost', 'direct-exports', 'no-evening-sales', 'missing-credit'].includes(story)
      ) {
        await expect(panel).not.toContainText('GST')
      } else {
        await expect(panel).toContainText('plus GST')
        await expect(panel).not.toContainText(/incl(?:udes?|\.)? GST/i)
      }
      await accessible(page)
    }
    offline()
  })
}

test('An evening reward keeps its qualifying days separate from optional membership', async ({
  page,
}) => {
  const offline = await open(page, prefix + 'evening-reward')
  const panel = page.getByRole('region', { name: /Details for/ })
  await expect(panel).toContainText('Virtual power plant · Optional')
  await expect(panel).toContainText('$0.80 per day without evening purchases')
  await expect(panel).toContainText('85% of qualifying days')
  await expect(panel).toContainText('first 24 kWh shared daily, then 20¢/kWh')
  await panel.locator('summary').click()
  await dailyPair(panel, 'Evening reward', '−$0.68', '−$0.68')
  offline()
})

test('A payment discount reduces daily costs separately from export credits', async ({ page }) => {
  const offline = await open(page, prefix + 'payment-discount')
  const panel = page.getByRole('region', { name: /Details for/ })
  await expect(panel).toContainText(
    '5% off purchases and supply for paying on time, plus 5% with direct debit',
  )
  await expect(panel).toContainText('Direct solar · 0¢/kWh all day')
  await panel.locator('summary').click()
  await dailyPair(panel, 'Payment discount', '−$0.11', '−$0.11')
  await dailyPair(panel, 'Net per day', '−$0.49 credit', '$0.81')
  offline()
})

for (const [story, terms, component] of [
  [
    'retailer-control',
    'Virtual power plant · Required Retailer control · Required',
    'Electricity bought',
  ],
  ['missing-credit', 'Direct solar · Credit unknown', 'Export credit'],
] as const) {
  test(story + ' · missing prices stay unknown alongside known supply', async ({ page }) => {
    const offline = await open(page, prefix + story)
    const panel = page.getByRole('region', { name: /Details for/ })
    await expect(panel).toContainText(terms)
    await expect(panel).toContainText('Yearly cost unavailable')
    await expect(panel).toContainText('Supply $1/day')
    await panel.locator('summary').click()
    await dailyPair(panel, component, 'Unknown', 'Unknown')
    await dailyPair(panel, 'Net per day', 'Unavailable', 'Unavailable')
    offline()
  })
}

test('Two expanded plans keep their own routines, star and current-plan savings', async ({
  page,
}, info) => {
  const offline = await open(page, 'plan-comparison--against-current')
  const boost = page.getByRole('article', { name: 'Evening Boost' })
  const trigger = boost.getByRole('button', { name: 'Evening Boost', exact: true })
  const star = boost.getByRole('button', { name: 'Shortlist Evening Boost' })
  const panel = boost.getByRole('region', { name: 'Details for Evening Boost' })
  await star.click()
  if (info.project.use.hasTouch) await trigger.tap()
  else await trigger.press('Space')
  await expect(panel).toHaveAttribute('aria-label', 'Details for Evening Boost')
  await expect(page.getByRole('main')).not.toContainText('GST')
  await expect(panel).toContainText('Direct solar · 4¢/kWh all day')
  await expect(panel).toContainText('18:00–21:00 · 26¢/kWh for the first 15 kWh, then 4¢/kWh')
  await expect(panel.getByRole('term')).toHaveText([
    /Balanced.*Evening sales/,
    /Set and forget.*No evening sales/,
  ])
  await expect(panel.getByRole('definition')).toHaveText(['−$64.85 credit', '$236.62 cost'])
  await panel.locator('summary').click()
  await dailyPair(panel, 'Stored solar sold', '7.68 kWh', '0 kWh')
  const sun = page.getByRole('button', { name: 'Sun Saver', exact: true })
  await sun.press('Enter')
  await expect(sun).toBeFocused()
  await expect(page.getByRole('region', { name: 'Details for Sun Saver' })).toContainText(
    '7¢/kWh all day',
  )
  await page.getByRole('radio', { name: 'Balanced' }).press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Maximise earnings' })).toBeFocused()
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await dailyPair(panel, 'Stored solar sold', '15 kWh', '0 kWh')
  await expect(panel.getByRole('definition').first()).toHaveText('−$352.18 credit')
  await expect(boost).toContainText('$209.64 less')
  await accessible(page)
  await boost.getByRole('button', { name: 'Close details for Evening Boost' }).press('Enter')
  await expect(trigger).toBeFocused()
  await expect(trigger).toBeInViewport()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(sun).toHaveAttribute('aria-expanded', 'true')
  await expect(boost).toContainText('first 15 kWh of stored solar')
  offline()
})

test('The winter breakdown separates listed prices from chosen charging and includes GST once', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--winter')
  await page.getByRole('button', { name: 'Timed', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Details for Timed' })
  await expect(panel).toContainText('$1.8823/day plus GST')
  await expect(panel).toContainText('Buy · before GST')
  await expect(panel).toContainText('excess price unknown')
  await expect(page.getByRole('main')).not.toContainText('Totals include GST')
  await expect(panel).toContainText('Free refill · 5.2 kWh at 11:00–15:00')
  await expect(panel).toContainText('Paid top-up · 3.66 kWh at 04:00–06:00')
  await expect(panel).toContainText('No rate shown for 06:00–11:00')
  await expect(panel.getByRole('term')).toHaveText([
    /Balanced.*Two timers/,
    /Set and forget.*Midday timer only/,
  ])
  await expect(panel.getByRole('definition')).toHaveText(['$1,212.26 cost', '$1,334.24 cost'])
  await panel.locator('summary').press('Enter')
  await dailyPair(panel, 'Supply', '$2.07', '$2.07')
  await dailyPair(panel, 'Net per day', '$2.07', '$4.57')
  await page.getByRole('radio', { name: 'Balanced' }).press('ArrowLeft')
  await expect(panel).toContainText('04:00–06:00 · 29.59¢/kWh')
  await expect(panel).not.toContainText(/Paid top-up|stored solar|Direct solar/)
  await dailyPair(panel, 'Net per day', '$2.07', '$5.23')
  offline()
})

for (const story of ['evening-boost', 'retailer-control', 'second-timer']) {
  test(
    story + ' · rates and open tables fit narrow screens and enlarged type',
    async ({ page }, info) => {
      const offline = await open(page, prefix + story, info.project.name === 'phone')
      const panel = page.getByRole('region', { name: /Details for/ })
      await panel.locator('summary').click()
      for (const width of [320, 390, 768]) {
        await page.setViewportSize({ width, height: 844 })
        for (const size of [16, 32]) {
          const issues = await panel.evaluate((root, px) => {
            document.documentElement.style.fontSize = px + 'px'
            return [
              document.documentElement,
              root,
              ...root.querySelectorAll('div,table,tr,td,th,li,summary,p,dd'),
            ]
              .filter(
                (e) =>
                  getComputedStyle(e).clipPath === 'none' &&
                  e.clientWidth &&
                  e.scrollWidth > e.clientWidth + 1,
              )
              .map((e) => e.textContent)
          }, size)
          expect(issues).toEqual([])
          if (width === 320 && size === 32) {
            const cells = panel.getByRole('row', { name: /Supply/ }).getByRole('cell')
            await expect(cells.first()).toContainText('Summer', { useInnerText: true })
            await expect(cells.last()).toContainText('Winter', { useInnerText: true })
          }
        }
      }
      offline()
    },
  )
}
