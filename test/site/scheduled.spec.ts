import { missingFeedIn } from '../fixtures/national.ts'
import { expect } from '@playwright/test'
import { test, enter, button } from './fixture.ts'
import { area, localEdition, scheduled } from './editions.ts'
import { accessible } from '../showcase/fixture.ts'

test('A winter purchase needs a confirmed allowance and the direct credit depends on the hour', async ({
  page,
  site,
}) => {
  const open = scheduled('uncapped')
  open.expiresAt = '2027-02-01T00:00:00Z'
  for (const [path, body] of await localEdition([scheduled(null), open]))
    site.catalogue.set(path, body)
  await enter(page, '5000')
  await button(page, 'Household settings').click()
  await page.getByRole('slider', { name: 'Winter solar' }).fill('12.5')
  await expect(page.getByRole('region', { name: 'Plan picks' })).toContainText('at listed rates')
  for (const [name, term] of [
    ['Open hours', 'No cap'],
    ['Check hours', 'Allowance unknown'],
  ] as const) {
    if (name === 'Check hours') await page.getByRole('tab', { name: 'Unpriced 1' }).click()
    const row = page.getByRole('article', { name })
    await expect(row.locator('.band.free')).toHaveAttribute('title', new RegExp(term))
    await expect(row.locator('.track').first()).toMatchAriaSnapshot(
      '- text: /11:00–15:00.*' + term + '/',
    )
    await button(page, name).click()
    await button(page, 'Plan info').click()
    await expect(row.getByRole('region', { name: 'Details for ' + name })).toContainText(
      '11:00–15:00 · 0¢/kWh · ' + term,
    )
    await button(page, 'Close details for ' + name).click()
    await button(page, 'Shortlist ' + name).click()
  }
  await button(page, 'Shortlist · 2').click()
  await button(page, 'Compare shortlisted plans').click()
  const cells = (name: RegExp) => page.getByRole('row', { name }).getByRole('cell')
  await expect(cells(/^Daily allowance/)).toHaveText(['No cap', 'Unknown'])
  await expect(cells(/^Sell 00:00/)).toHaveText([
    /4¢.*\n09:00–15:00 · 12¢.*\n.*4¢/,
    /4¢.*\n09:00–15:00 · 12¢.*\n.*4¢/,
  ])
  await expect(page.getByRole('rowheader', { name: /One year at listed rates/ })).toBeVisible()
  await expect(cells(/^Yearly estimate/)).toHaveText([
    /\$/,
    /Unavailable.*Shared allowance unknown/,
  ])
  await page.context().setOffline(true)
  await page.clock.setFixedTime(new Date(open.expiresAt))
  await page.getByRole('slider', { name: 'Winter solar' }).fill('15')
  await expect(page.getByRole('complementary', { name: 'Plan catalogue' })).toContainText(
    '35 days old',
  )
  await expect(cells(/^Yearly estimate/)).toHaveText([
    /\$/,
    /Unavailable.*Shared allowance unknown/,
  ])
  await expect(page.getByRole('main')).not.toContainText(/renewal|Review due|due for review/)
  await accessible(page)
})

test('One Sell row keeps battery hours and a shared daily limit in the details', async ({
  page,
  site,
}) => {
  const row = scheduled('uncapped')
  const schedule = row.schedule!
  const period = {
    days: 'daily' as const,
    from: '17:00',
    until: '21:00',
    price: '0.27',
    allowance: { firstKWh: 5, excess: '0.06' },
  }
  schedule.sell = { default: '0.04', periods: [period] }
  schedule.stored = { default: null, periods: [period] }
  schedule.sharedExportTier = true
  for (const [path, body] of await localEdition([row])) site.catalogue.set(path, body)
  await enter(page, '5000')
  const plan = page.getByRole('article', { name: 'Open hours' })
  await expect(plan.locator('.track strong')).toHaveText(['Buy', 'Sell'])
  await page.context().setOffline(true)
  await expect(plan.locator('.band.boost')).toHaveCount(1)
  await expect(plan.locator('.tier span:visible')).toHaveText([/^(27¢ → 6¢|27→6)\*$/, '5 kWh'])
  await expect(plan.locator('.track').last()).toMatchAriaSnapshot(
    '- text: /17:00–21:00.*27¢.*5 kWh shared daily, then 6¢/',
  )
  await button(page, 'Open hours').click()
  const rates = plan.locator('.rates')
  await expect(rates).toContainText('17:00–21:00 · Same rate for eligible battery exports.')
  await expect(rates).toContainText('Solar and battery exports share the daily limit.')
  await expect(rates).not.toContainText('Direct solar')
  await expect(rates.getByText(/27¢\/kWh/)).toHaveCount(1)
  await expect(rates).not.toContainText('Stored solar only')
  await expect(plan.getByRole('note')).toHaveCount(0)
  await accessible(page)
})

test('A reviewed daily export rate gives a usable timer until the household stops selling', async ({
  page,
  site,
}) => {
  const row = scheduled('uncapped')
  const schedule = row.schedule!
  const period = { days: 'daily' as const, from: '17:00', until: '21:00', price: '0.29' }
  schedule.sell = { default: '0.03', periods: [period] }
  schedule.stored = { default: null, periods: [period] }
  row.checks.push('net metering', 'no premium feed-in tariff')
  for (const [path, body] of await localEdition([row])) site.catalogue.set(path, body)
  await enter(page, '5000')
  const plan = page.getByRole('article', { name: 'Open hours' })
  await button(page, 'Open hours').click()
  await page.context().setOffline(true)
  await expect(plan).not.toContainText(/Check eligibility|Check first|Confirm the evening credit/)
  await expect(
    plan.getByRole('list', { name: 'What to check' }).getByRole('listitem'),
  ).toContainText(['Net metering required', 'No premium feed-in tariff'])
  const timer = plan.getByText(/Schedule battery exports from 17:00 to 21:00 to earn 29¢\/kWh/)
  await expect(timer).toBeVisible()
  await button(page, 'Adjust preferences').click()
  await page.getByRole('slider', { name: 'Spare stored solar to sell' }).press('Home')
  await expect(timer).toHaveCount(0)
  await expect(plan.locator('.rates')).toContainText('29¢/kWh')
  await expect(plan.getByRole('note')).toHaveCount(0)
})

test('A separate circuit keeps its explanation below the settings and shows the known usage cost', async ({
  page,
  site,
}) => {
  const plan = scheduled('uncapped')
  plan.controlledLoad = true
  plan.purchaseGST = 'add-10-percent'
  plan.automatic = {
    holds: [],
    circuits: [{ index: 0, unitPrice: '0.10', supplyAUD: null, from: null, through: null }],
    membership: '50',
    greenDaily: '0.05',
    metering: '0.20',
    peak: { from: '16:00', until: '20:00', price: '0.40' },
    changes: [{ from: '01-01', through: '12-31', price: '1.20' }],
    guaranteed: null,
  }
  for (const [path, body] of await localEdition([plan, scheduled(null)]))
    site.catalogue.set(path, body)
  await enter(page, '5000')
  const note = page.getByText(/On separate tariffs/)
  await expect(button(page, 'Check hours')).toBeVisible()
  await expect(note).toHaveCount(0)
  await expect(button(page, 'Open hours')).toHaveCount(0)
  await page.context().setOffline(true)
  await button(page, 'No controlled load').click()
  const load = page.getByRole('group', { name: 'Controlled load' })
  await expect(load.getByRole('radio')).toHaveCount(2)
  await expect(load.getByRole('radio', { name: 'No' })).toBeChecked()
  await load.getByRole('radio', { name: 'Yes' }).check()
  await button(page, 'Household settings').click()
  await expect(button(page, 'Open hours')).toBeVisible()
  await expect(button(page, 'Check hours')).toHaveCount(0)
  await expect(note).toBeVisible()
  await expect(page.getByRole('article', { name: 'Open hours' }).locator('.supply')).toHaveText(
    'Supply $1.32/day',
  )
  const top = await note.boundingBox()
  const settings = await button(page, 'Household settings Edited').boundingBox()
  expect(top!.y).toBeGreaterThanOrEqual(settings!.y + settings!.height)
  await button(page, 'Open hours').click()
  await button(page, 'Plan info').click()
  const details = page.getByRole('region', { name: 'Details for Open hours' })
  await expect(details).toContainText('Dedicated use · 11¢/kWh')
  await expect(details).toContainText('33¢/kWh')
  await expect(details).toContainText('Supply 01-01 to 12-31 (month–day) · $1.32/day')
  await expect(details).toContainText('Monthly peak · $0.44/kW per day')
  await expect(details).toContainText('Meter · $0.22/day')
  await expect(details).toContainText('Membership · $50.00/year')
  await expect(details).toContainText('GreenPower · 5¢/day')
  await expect(details).toContainText('Separate circuit daily charge missing')
  await expect(details).toContainText('Electricity bought only')
  await expect(details).toContainText('Yearly cost')
  await expect(details).toContainText('Unavailable')
})

test('A three-hour export drop fits inside the existing Sell band', async ({ page, site }) => {
  const plan = scheduled('uncapped')
  plan.supplyAUD = '1.25'
  plan.schedule!.sell.periods = [
    {
      from: '18:00',
      until: '21:00',
      days: 'daily',
      price: '0.10',
      allowance: { firstKWh: 8, excess: '0.01' },
    },
  ]
  for (const [path, body] of await localEdition([plan])) site.catalogue.set(path, body)
  await enter(page, '5000')
  const row = page.getByRole('article', { name: 'Open hours' })
  await expect(row.locator('.supply')).toHaveText('Supply $1.25/day')
  const band = row.locator('.band.boost')
  await expect(band).toHaveAttribute('title', /18:00–21:00.*10¢.*first 8 kWh, then 1¢/)
  await page.context().setOffline(true)
  const width = page.viewportSize()!.width
  for (const size of width < 500 ? [width, 320] : [width]) {
    await page.setViewportSize({ width: size, height: 844 })
    const lines = band.locator('.tier span:visible')
    await expect(lines).toHaveText([size < 500 ? '10→1*' : '10¢ → 1¢*', '8 kWh'])
    expect(
      await lines.evaluateAll((labels) =>
        labels.every((label) => label.scrollWidth <= label.clientWidth + 1),
      ),
    ).toBe(true)
    const heights = await row
      .locator('.rail')
      .evaluateAll((rails) => rails.map((rail) => rail.clientHeight))
    expect(heights).toEqual([heights[0], heights[0]])
  }
})

test('An omitted feed-in tariff earns an estimated zero with a note in plan details', async ({
  page,
  site,
}) => {
  const plan = {
    ...missingFeedIn(area),
    name: 'Basic standing offer',
    offerType: 'STANDING' as const,
  }
  for (const [path, body] of await localEdition([plan])) site.catalogue.set(path, body)
  await enter(page, '5000')
  const row = page.getByRole('article', { name: plan.name })
  await expect(row.locator('dd.missing')).toHaveCount(0)
  await button(page, plan.name).click()
  const details = row.getByRole('region', { name: 'Details for ' + plan.name })
  await expect(details).toContainText(
    'No feed-in tariff is listed. We assume you earn 0¢/kWh for solar exports.',
  )
  await expect(details).not.toContainText('Export credit unconfirmed')
  await expect(details).not.toContainText('Sell spare solar')
})
