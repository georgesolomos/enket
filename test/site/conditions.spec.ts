import { expect } from '@playwright/test'
import { test, enter, button, pauseNextComparison } from './fixture.ts'
import { appliances, localEdition, scheduled, area } from './editions.ts'
import { recurring } from '../fixtures/national.ts'
import { accessible } from '../showcase/fixture.ts'

test('The exact source distinguishes two offers with the same friendly name', async ({
  page,
  site,
}) => {
  const rows = ['FIRST', 'SECOND'].map((id) => ({
    ...recurring(area, id + '1@EME'),
    pricingModel: id === 'FIRST' ? ('SINGLE_RATE' as const) : ('TIME_OF_USE' as const),
    name: id === 'FIRST' ? 'Shared name' : 'Shared name - SA Power Networks',
  }))
  for (const [path, body] of await localEdition(rows)) site.catalogue.set(path, body)
  await enter(page, '5000')
  await page.getByText('Catalogue details').click()
  const sources = page.getByRole('complementary', { name: 'Plan catalogue' }).locator('dt')
  await expect(sources).toHaveCount(2)
  for (const id of ['FIRST1@EME', 'SECOND1@EME'])
    await expect(sources.filter({ hasText: id })).toContainText(id + ' · 1 Dec 2026')
  await page.context().setOffline(true)
  const first = 'Example · Shared name · Single rate'
  const second = 'Example · Shared name · Time of use'
  await expect(page.locator('article h3')).not.toContainText([/@EME|2026/])
  for (const [name, label] of [
    [first, 'Single'],
    [second, 'TOU'],
  ] as const) {
    const row = page.getByRole('article', { name })
    await expect(row.locator('.buy [title]')).toHaveText(label)
    await expect(row.locator('.buy')).toContainText(name.split(' · ').at(-1)!)
  }
  const rates = page.getByRole('combobox', { name: 'Usage rates' })
  const labels = page.locator('article .buy [title]')
  const titles = page.locator('article h3')
  for (const [filter, title] of [
    ['timed', second],
    ['single', first],
  ] as const) {
    const apply = await pauseNextComparison(page)
    await rates.selectOption(filter)
    await expect(page.locator('.example')).toHaveAttribute('aria-busy', 'true')
    await expect(titles).toHaveCount(2)
    await expect(labels).toHaveCount(2)
    await apply()
    await expect(titles).toHaveText([title])
    await expect(labels).toHaveCount(0)

    const restore = await pauseNextComparison(page)
    await rates.selectOption('any')
    await expect(page.locator('.example')).toHaveAttribute('aria-busy', 'true')
    await expect(titles).toHaveText([title])
    await expect(labels).toHaveCount(0)
    await restore()
    await expect(titles).toHaveCount(2)
    await expect(labels).toHaveCount(2)
  }
  await button(page, 'Add my current plan').click()
  await page.getByRole('combobox', { name: 'Retailer' }).selectOption({ label: 'Example' })
  await button(page, 'Find by plan ID').click()
  await page.getByRole('textbox', { name: 'Exact plan ID' }).fill('SECOND1@EME')
  await page.getByRole('button', { name: /Use Shared name/ }).click()
  await expect(
    page.getByRole('button', { name: /Change Current plan/i }).locator('strong'),
  ).toHaveText(second)
  await button(page, 'Shortlist ' + second).press('Space')
  await button(page, 'Shortlist ' + first).press('Space')
  await button(page, 'Shortlist · 2').click()
  await button(page, 'Compare shortlisted plans').click()
  const table = page.getByRole('table', { name: 'Shortlisted plans' })
  await expect(table.getByRole('columnheader', { name: second })).toContainText('SECOND1@EME')
  await button(page, 'Back to shortlist').press('Enter')
  await button(page, second).press('Enter')
  await expect(button(page, second)).toBeFocused()
  await expect(button(page, first)).toHaveAttribute('aria-expanded', 'false')
  await expect(button(page, second)).toHaveAttribute('aria-expanded', 'true')
  await button(page, 'Plan info').click()
  await expect(page.getByLabel('Plan information')).toContainText('SECOND1@EME')
  await expect(page.getByLabel('Plan information')).toContainText('Shared name - SA Power Networks')
  await accessible(page)
})

test('Matching tariffs retain distinct bill IDs without guessing a missing type', async ({
  page,
  site,
}) => {
  const rows = ['FIRST1@EME', 'SECOND1@EME'].map((id) => ({
    ...recurring(area, id),
    name: 'Shared name',
  }))
  for (const [path, body] of await localEdition(rows)) site.catalogue.set(path, body)
  await enter(page, '5000')
  for (const { planId } of rows) {
    const row = page.getByRole('article', { name: 'Example · Shared name · ' + planId })
    await expect(row).toBeVisible()
    await expect(row.locator('.buy [title]')).toHaveCount(0)
  }
})

test('A supported schedule does not need an empty home section', async ({ page, site }) => {
  for (const [path, body] of await localEdition([scheduled('uncapped')]))
    site.catalogue.set(path, body)
  await enter(page, '5000')
  await button(page, 'Open hours').click()
  await expect(page.getByLabel('Plan features')).toContainText('No cap')
  await expect(page.getByRole('heading', { name: 'For this home' })).toHaveCount(0)
  await expect(page.getByLabel('For this home')).toHaveCount(0)
})

test('Payment conditions omit zero discounts without relaxing on-time payment', async ({
  page,
  site,
}) => {
  const rows = [
    { ...recurring(area, 'PAY1@EME'), name: 'Pay now', payment: { onTime: 5, debit: 0 } },
    { ...recurring(area, 'DEBIT1@EME'), name: 'Debit', payment: { onTime: 0, debit: 4 } },
  ]
  for (const [path, body] of await localEdition(rows)) site.catalogue.set(path, body)
  await enter(page, '5000')
  for (const [name, message] of [
    ['Pay now', '5% off purchases and supply for paying on time'],
    ['Debit', '4% off purchases and supply with direct debit when paid on time'],
  ] as const) {
    await button(page, name).click()
    const plan = page.getByRole('region', { name: 'Details for ' + name })
    await expect(plan).toContainText(message)
    await expect(plan).not.toContainText(/\b0%/)
    await button(page, 'Close details for ' + name).click()
  }
})

test('Equipment restrictions and unknown checks remain distinct from a refusal', async ({
  page,
  site,
}) => {
  const row = recurring(area)
  row.requires = ['no-solar', 'grid-charging', 'stored-sales']
  row.checks = ['meter', 'network-tariff', 'Check the three-phase service']
  for (const [path, body] of await localEdition([row])) site.catalogue.set(path, body)
  await enter(page, '5000')
  await page.getByRole('tab', { name: 'Restricted 1' }).click()
  await button(page, 'BUY').click()
  const plan = page.getByRole('article')
  await expect(plan).toContainText('Requires a home without solar')
  await expect(page.getByLabel('Plan features')).toContainText(
    'A home without solar, grid charging, and stored energy sales',
  )
  await expect(page.getByRole('list', { name: 'What to check' })).toContainText(
    'Check the three-phase service',
  )
  await button(page, 'Plan info').click()
  await expect(page.getByLabel('Plan information')).not.toContainText(
    'Check the three-phase service',
  )
  await expect(plan).not.toContainText('You declined')
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(plan).toContainText('You declined stored energy sales')
  await expect(plan).not.toContainText(/no-solar|grid-charging|stored-sales/)
})

test('A limited routine keeps its supply conditions beside the example', async ({ page, site }) => {
  const row = appliances()
  row.checks = ['network-tariff', 'smart-meter', 'upgrade-fees']
  for (const [path, body] of await localEdition([row])) site.catalogue.set(path, body)
  await enter(page, '5000')
  await expect(page.getByRole('article')).toContainText(
    'network tariff · smart meter · upgrade fees',
  )
})

test('Pick prices stay aligned as a bill becomes a four-digit credit and a long winter name changes', async ({
  page,
  site,
}, info) => {
  const battery = {
    ...recurring(area, 'BOOST1@EME'),
    name: 'Evening Battery Plan',
    supplyAUD: '1.50',
    sale: {
      from: '18:00' as const,
      until: '21:00' as const,
      first: '0.35',
      firstKWh: 15,
      tail: '0.04',
    },
  }
  const winter = {
    ...recurring(area, 'FLAT1@EME'),
    name: 'Everyday Home Electricity (Flexible Rate) South',
    supplyAUD: '0.90',
    directAUDPerKWh: '0.01',
  }
  for (const [path, body] of await localEdition([battery, winter])) site.catalogue.set(path, body)
  await enter(page, '5000')
  const picks = page.getByRole('region', { name: 'Plan picks' })
  await expect(picks).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await page.context().setOffline(true)
  for (const width of info.project.use.hasTouch ? [320, 390] : [1024, 1300]) {
    await page.setViewportSize({ width, height: 844 })
    const offsets = []
    for (const [routine, cost, name] of [
      ['Set and forget', '$233.11/year', winter.name],
      ['Maximise earnings', '−$1,440.48/year', battery.name],
    ] as const) {
      await page.getByRole('radio', { name: routine }).press('Space')
      await expect(picks.locator('.cost').first()).toHaveText(cost)
      await expect(picks.getByRole('definition').last()).toContainText(name)
      const measurements = await picks.locator('.cost').evaluateAll((prices) =>
        prices.map((price) => {
          const box = price.getBoundingClientRect()
          const cell = price.closest('dd')!.getBoundingClientRect()
          return {
            top: box.top - price.closest('dl')!.getBoundingClientRect().top,
            height: box.height,
            line: parseFloat(getComputedStyle(price).lineHeight),
            fits: box.x >= cell.x - 1 && box.right <= cell.right + 1,
          }
        }),
      )
      expect(measurements).toHaveLength(3)
      for (const { top, height, line, fits } of measurements) {
        expect(fits).toBe(true)
        expect(height).toBeLessThanOrEqual(line + 1)
        offsets.push(top)
      }
    }
    expect(Math.max(...offsets) - Math.min(...offsets)).toBeLessThanOrEqual(1)
  }
})

test('The disclosure arrow follows the last word of a wrapped plan name', async ({
  page,
  site,
}) => {
  const name = 'Evening Battery Saver'
  const plan = { ...recurring(area), name }
  for (const [path, body] of await localEdition([plan])) site.catalogue.set(path, body)
  await enter(page, '5000')
  const trigger = button(page, name)
  await expect(trigger).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await trigger.press('Space')
  await expect(trigger).toBeFocused()
  for (const width of [1300, 960, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    const gap = await trigger.evaluate((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      const text = walker.nextNode()!
      const range = document.createRange()
      range.selectNodeContents(text)
      const last = Array.from(range.getClientRects()).at(-1)!
      const arrow = el.querySelector('svg')!.getBoundingClientRect()
      const nameBox = el.getBoundingClientRect()
      const buy = el.closest('article')!.querySelector('.track')!.getBoundingClientRect()
      const style = getComputedStyle(el)
      const ring = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth)
      return {
        clearsRates: nameBox.right + ring <= buy.left || nameBox.bottom + ring <= buy.top,
        x: arrow.left - last.right,
        y: arrow.top + arrow.height / 2 - last.top - last.height / 2,
      }
    })
    expect(gap.clearsRates, 'Focus ring at ' + width + ' px').toBe(true)
    expect(gap.x).toBeGreaterThanOrEqual(0)
    expect(gap.x).toBeLessThan(10)
    expect(Math.abs(gap.y)).toBeLessThan(3)
  }
})

test('An offline opt-in changes the picks without unlocking bespoke purchases', async ({
  page,
  site,
}) => {
  const card = recurring(area, 'CARD')
  card.name = 'Card plan'
  card.signUp = ['Seniors Card']
  const purchase = recurring(area, 'PURCHASE')
  purchase.name = 'Installer plan'
  purchase.signUp = ['qualifying solar purchase']
  purchase.checks = ['no optional GreenPower', 'Check the installer contract']
  purchase.supplyAUD = '0'
  for (const [path, body] of await localEdition([card, purchase])) site.catalogue.set(path, body)
  await enter(page, '5000', false, false)
  const picks = page.getByRole('region', { name: 'Plan picks' })
  await expect(picks).toContainText('No ordinary switch')
  await expect(page.getByRole('tab', { name: 'Matches 0' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByRole('article')).toHaveCount(0)
  await page.getByRole('tab', { name: 'Restricted 2' }).click()
  await expect(page.getByText('Qualifying solar purchase')).toBeVisible()
  await expect(button(page, 'Card plan')).toBeVisible()
  await expect(page.getByRole('article', { name: 'Installer plan' })).not.toContainText(
    /To join|For review only/,
  )
  await button(page, 'Installer plan').click()
  await expect(page.getByRole('list', { name: 'What to check' })).toContainText(
    'Check the installer contract',
  )
  await expect(page.getByText('Optional GreenPower excluded')).toBeHidden()
  await page.getByText('Estimate assumptions').click()
  await expect(page.getByText('Optional GreenPower excluded')).toBeVisible()
  const search = page.getByRole('searchbox', { name: 'Search all plans' })
  await search.fill('installer')
  await page.getByRole('tab', { name: 'Restricted 1' }).press('ArrowLeft')
  await expect(page.getByRole('tab', { name: 'Matches 0' })).toBeFocused()
  await expect(search).toHaveValue('installer')
  await search.fill('')
  await page.getByRole('tab', { name: 'Matches 0' }).click()
  const before = site.requests.length
  await page.context().setOffline(true)
  await button(page, 'Household settings').click()
  const seniors = page.getByRole('checkbox', { name: /current Seniors Card/ })
  await expect(seniors).not.toBeChecked()
  await seniors.check()
  await expect(picks).toContainText('Card plan')
  await expect(picks).not.toContainText('Installer plan')
  await expect(page.getByRole('tab', { name: 'Matches 1' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Restricted 1' })).toBeVisible()
  await expect(button(page, 'Card plan')).toBeVisible()
  await expect(button(page, 'Installer plan')).toHaveCount(0)
  await accessible(page)
  await seniors.uncheck()
  await expect(page.getByRole('article')).toHaveCount(0)
  await expect(picks).toContainText('No ordinary switch')
  expect(site.requests.length).toBe(before)
})

test('An active short offer can lead for the year and explains both end dates offline', async ({
  page,
  site,
}) => {
  const base = recurring(area, 'Base')
  const short = recurring(area, 'Short')
  short.effectiveTo = '2027-03-01T00:00:00Z'
  short.creditDates = { from: '2026-12-01', through: '2027-02-28' }
  short.supplyAUD = '0.50'
  for (const [path, body] of await localEdition([base, short])) site.catalogue.set(path, body)
  await enter(page, '5000', true, false)
  const picks = page.getByRole('region', { name: 'Plan picks' })
  await expect(picks.getByRole('definition').first()).toContainText('Short')
  await page.context().setOffline(true)
  await button(page, 'Short').click()
  const details = page.getByRole('region', { name: 'Details for Short' })
  await expect(details).toContainText('The offer ends on 1 Mar 2027.')
  await expect(details).toContainText('The listed export credit runs through 28 Feb 2027.')
  const assumption = details.getByText('We assume today’s rates continue for the full year.')
  await expect(assumption).toBeHidden()
  await details.getByText('Estimate assumptions').click()
  await expect(assumption).toBeVisible()
  await button(page, 'Household settings').click()
  await page.getByRole('slider', { name: 'Winter consumption' }).fill('25')
  await expect(page.locator('.matches')).toContainText('2 yearly estimates')
  await expect(details).toContainText('Check what applies afterwards.')
})

for (const solar of [false, true])
  for (const battery of [false, true]) {
    test(`Browse all three tabs offline with solar ${solar} and battery ${battery}`, async ({
      page,
      site,
    }) => {
      const card = scheduled(null)
      card.signUp = ['Seniors Card']
      const closed = recurring(area, 'CLOSED1@EME')
      closed.enrolment = 'closed'
      const base = scheduled('uncapped')
      for (const [path, body] of await localEdition([base, card, closed]))
        site.catalogue.set(path, body)
      await enter(page, '5000', solar, battery)
      const tabs = page.getByRole('tablist').getByRole('tab')
      await expect(tabs).toHaveText(['Matches 1', 'Restricted 2', 'Unpriced 0'])
      const picks = page.getByRole('region', { name: 'Plan picks' })
      const original = await picks.innerText()
      const requests = site.requests.length
      await page.context().setOffline(true)
      await tabs.nth(0).press('ArrowRight')
      await expect(tabs.nth(1)).toBeFocused()
      await expect(page.getByRole('article', { name: 'Check hours' })).toContainText(
        'Seniors Card required',
      )
      await expect(picks).toHaveText(original, { useInnerText: true })
      await button(page, 'Shortlist Check hours').click()
      await button(page, 'Household settings').click()
      await page.getByRole('checkbox', { name: /current Seniors Card/ }).check()
      if (solar) {
        // With enough solar no midday purchase needs the missing allowance.
        await expect(tabs).toHaveText(['Matches 2', 'Restricted 1', 'Unpriced 0'])
        await page.getByRole('slider', { name: 'Winter solar' }).fill('0')
      }
      await expect(tabs).toHaveText(['Matches 1', 'Restricted 1', 'Unpriced 1'])
      const afterAnswer = await picks.innerText()
      await tabs.nth(1).press('End')
      await expect(tabs.nth(2)).toBeFocused()
      await expect(button(page, 'Shortlist Check hours')).toHaveAttribute('aria-pressed', 'true')
      const row = page.getByRole('article')
      await expect(row.locator('.hours p')).toHaveText('The shared allowance is unknown.')
      await expect(row.locator('dd.missing').first()).toHaveText(/Unavailable/)
      await expect(row.locator('dd.missing small')).toHaveCount(0)
      await tabs.nth(2).press('ArrowRight')
      await expect(tabs.nth(0)).toBeFocused()
      await expect(picks).toHaveText(afterAnswer, { useInnerText: true })
      expect(site.requests.length).toBe(requests)
    })
  }
