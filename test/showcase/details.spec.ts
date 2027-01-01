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
function entry(panel: Locator, label: string) {
  return panel
    .locator('dl > div')
    .filter({ has: panel.page().getByRole('term').filter({ hasText: label }) })
    .getByRole('definition')
}
function calculations(panel: Locator) {
  return panel.getByRole('button', { name: 'Calculations' })
}
for (const [story, feature, fit, question] of [
  ['evening-boost', 'Evening export boost', '7.68 kWh/day from battery', null],
  ['direct-exports', 'Credit for direct solar', '42.7 kWh/day from panels', null],
  ['no-evening-sales', 'Evening export boost', 'Evening sales are off', null],
  ['second-timer', 'Low rate until 06:00', '18.8 kWh of 24 kWh shared', null],
  ['midday-only', 'Low rate until 06:00', '3.31 kWh per winter day', null],
  ['steady', 'Free midday charging', '3.31 kWh per winter day', null],
  ['retailer-control', 'Retailer-managed battery', 'Amount unknown', 'monthly allowance'],
  ['evening-reward', 'Daily reward', 'Keep enough for evening use', null],
  [
    'payment-discount',
    'Two payment discounts',
    'On-time payment and direct debit',
    'both discounts together',
  ],
  [
    'missing-credit',
    'Lower rates outside 16:00–20:00',
    'Credit unknown for spare solar',
    'when does it end',
  ],
  ['disputed-hours', 'Advertised free hours', 'physical room only', 'price per kWh'],
] as const) {
  test('Plan details · ' + story, async ({ page }) => {
    const offline = await open(page, prefix + story)
    const panel = page.getByRole('region', { name: /Details for/ })
    const copy = (await panel.innerText()).replace(/\s+/g, ' ')
    const order = [
      'Plan features',
      'Main offer',
      feature,
      'Key condition',
      'Virtual power plant',
      'Retailer control',
      'For this home',
      fit,
      ...(question ? ['Ask the retailer', question] : []),
      'Hours and rates',
      'Plan info',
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
    await expect(entry(panel, 'Main offer')).toHaveText(feature)
    await expect(panel.getByRole('table')).toHaveCount(0)
    await expect(entry(panel, 'Plan ID')).toHaveCount(0)
    await expect(panel.getByText(/Yearly estimates on/)).not.toBeVisible()
    const info = panel.getByRole('button', { name: 'Plan info' })
    await info.press('Enter')
    await expect(info).toBeFocused()
    await expect(info).toHaveAttribute('aria-expanded', 'true')
    await expect(entry(panel, 'Plan ID')).toBeVisible()
    await expect(entry(panel, 'Reviewed')).toHaveText('28 Dec 2026')
    await expect(panel).not.toContainText('Check eligibility')
    await accessible(page)
    if (story === 'disputed-hours') {
      await expect(panel).toContainText('13.3 kWh')
      await expect(panel).toContainText('11:00–14:00 · Price unconfirmed')
      await expect(panel).not.toContainText(/\$|¢|Free refill/)
      await expect(calculations(panel)).toHaveCount(0)
    } else {
      await calculations(panel).press('Enter')
      await expect(calculations(panel)).toBeFocused()
      await expect(info).toHaveAttribute('aria-expanded', 'false')
      await expect(entry(panel, 'Plan ID')).toHaveCount(0)
      await expect(panel.getByRole('table', { name: 'Average daily costs' })).toBeVisible()
      await expect(panel).not.toContainText(/plus GST|before GST/)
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
  await expect(entry(panel, 'Virtual power plant')).toHaveText('Optional')
  await expect(panel).toContainText('$0.80 per day without evening purchases')
  await expect(panel.getByText(/85% of qualifying days/)).toBeHidden()
  await panel.getByText('Estimate assumptions').click()
  await expect(panel.getByText(/85% of qualifying days/)).toBeVisible()
  await expect(panel).toContainText('first 24 kWh shared daily, then 22¢/kWh')
  await calculations(panel).click()
  await dailyPair(panel, 'Evening reward', '−$0.68', '−$0.68')
  offline()
})

test('A payment discount reduces daily costs separately from export credits', async ({ page }) => {
  const offline = await open(page, prefix + 'payment-discount')
  const panel = page.getByRole('region', { name: /Details for/ })
  await expect(panel).toContainText(
    '5% off purchases and supply for paying on time, plus 5% with direct debit',
  )
  await expect(panel.locator('.rates')).toContainText('0¢/kWh all day')
  await expect(panel.locator('.rates')).not.toContainText('Direct solar')
  await calculations(panel).click()
  await dailyPair(panel, 'Payment discount', '−$0.11', '−$0.11')
  await dailyPair(panel, 'Net per day', '−$0.49 credit', '$0.81')
  offline()
})

for (const [story, terms, component] of [
  ['retailer-control', null, 'Electricity bought'],
  ['missing-credit', 'Credit unknown', 'Export credit'],
] as const) {
  test(story + ' · missing prices stay unknown alongside known supply', async ({ page }) => {
    const offline = await open(page, prefix + story)
    const panel = page.getByRole('region', { name: /Details for/ })
    if (terms) await expect(panel).toContainText(terms)
    else {
      await expect(entry(panel, 'Virtual power plant')).toHaveText('Required')
      await expect(entry(panel, 'Retailer control')).toHaveText('Required')
    }
    await expect(entry(panel, 'Yearly cost')).toContainText('Unavailable')
    await expect(panel).toContainText(terms ? 'Supply $1.00/day' : 'Supply $1.10/day')
    await calculations(panel).click()
    await dailyPair(panel, component, 'Unknown', 'Unknown')
    await dailyPair(panel, 'Net per day', 'Unavailable', 'Unavailable')
    offline()
  })
}

test('The first view keeps both sets of values aligned and leaves room for the next plan', async ({
  page,
}, info) => {
  const offline = await open(page, 'plan-comparison--against-current')
  const columns = []
  for (const name of ['Sun Saver', 'Evening Boost']) {
    const plan = page.getByRole('article', { name })
    const trigger = plan.getByRole('button', { name, exact: true })
    if (info.project.use.hasTouch) await trigger.tap()
    else await trigger.press('Enter')
    const panel = plan.getByRole('region', { name: 'Details for ' + name })
    await expect(panel.getByRole('heading', { name: 'Plan features' })).toBeVisible()
    await expect(panel.getByRole('heading', { name: 'For this home' })).toBeVisible()
    const positions = await panel.evaluate((el) => ({
      height: el.getBoundingClientRect().height,
      viewport: innerHeight,
      values: [...el.querySelectorAll('dd')]
        .filter((d) => d.clientWidth)
        .map((d) => Math.round(d.getBoundingClientRect().left)),
    }))
    expect(positions.height).toBeLessThan(positions.viewport)
    columns.push(...positions.values)
  }
  expect(new Set(columns).size).toBe(1)
  const panel = page.getByRole('region', { name: 'Details for Sun Saver' })
  const toggle = panel.getByRole('button', { name: 'Plan info' })
  await toggle.press('Enter')
  await expect(entry(panel, 'Plan ID')).toHaveText('Sun Saver')
  await expect(entry(panel, 'Network')).toHaveText('Example network')
  await toggle.press('Space')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(toggle).toBeFocused()
  await expect(entry(panel, 'Plan ID')).toHaveCount(0)
  await accessible(page)
  offline()
})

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
  await expect(entry(panel, 'Key condition')).toHaveText('Stored solar only · daily cap')
  await expect(panel.locator('.rates')).toContainText('4¢/kWh all day')
  await expect(panel.locator('.rates')).not.toContainText('Direct solar')
  await expect(panel).toContainText('18:00–21:00 · 26¢/kWh for the first 15 kWh, then 4¢/kWh')
  await calculations(panel).press('Enter')
  const annual = panel.getByLabel('Yearly estimates', { exact: true })
  await expect(annual.getByRole('term')).toHaveText([
    'Balanced · selected · Evening sales',
    'Set and forget · No evening sales',
  ])
  await expect(annual.getByRole('definition')).toHaveText(['−$64.85 credit', '$236.62 cost'])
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
  await expect(entry(panel, 'Summer exports')).toHaveText('15 kWh/day from battery')
  await expect(calculations(panel)).toHaveAttribute('aria-expanded', 'true')
  await dailyPair(panel, 'Stored solar sold', '15 kWh', '0 kWh')
  await expect(annual.getByRole('definition').first()).toHaveText('−$352.18 credit')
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
  await expect(panel).toContainText('$2.07/day')
  await expect(page.getByRole('main')).toContainText('Buy rates include GST')
  await expect(panel).toContainText('excess price unknown')
  await expect(page.getByRole('main')).not.toContainText('Totals include GST')
  await expect(panel).toContainText('Charge 5.2 kWh at 11:00–15:00')
  await expect(panel).toContainText('Paid top-up 3.66 kWh at 04:00–06:00')
  await expect(panel).toContainText('No rate shown for 06:00–11:00')
  await calculations(panel).press('Enter')
  const annual = panel.getByLabel('Yearly estimates', { exact: true })
  await expect(annual.getByRole('term')).toHaveText([
    'Balanced · selected · Two timers',
    'Set and forget · Midday timer only',
  ])
  await expect(annual.getByRole('definition')).toHaveText(['$1,212.26 cost', '$1,334.24 cost'])
  await dailyPair(panel, 'Supply', '$2.07', '$2.07')
  await dailyPair(panel, 'Net per day', '$2.07', '$4.57')
  await page.getByRole('radio', { name: 'Balanced' }).press('ArrowLeft')
  await expect(panel).toContainText('04:00–06:00 · 32.55¢/kWh')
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
      await calculations(panel).click()
      for (const width of [320, 390, 768]) {
        await page.setViewportSize({ width, height: 844 })
        for (const size of [16, 32]) {
          const issues = await panel.evaluate((root, px) => {
            document.documentElement.style.fontSize = px + 'px'
            return [
              document.documentElement,
              root,
              ...root.querySelectorAll('div,table,tr,td,th,li,button,p,dt,dd'),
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
