import { accessible } from '../showcase/fixture.ts'
import { expect, type Page } from '@playwright/test'
import { winter as winterEdition } from '../fixtures/comparison.ts'
import { checkFilters } from '../helpers/filters.ts'
import { pin } from '../helpers/households.ts'
import { test, button, enter, pauseNextComparison } from './fixture.ts'

test('All sixteen filter combinations preserve exact Base savings offline', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await pin(page, 'Base')
  await page.context().setOffline(true)
  await checkFilters(page)
  await button(page, 'Shortlist · 2').click()
  await expect(page.getByRole('article')).toHaveCount(2)
  await button(page, 'Shortlist Discount').click()
  await button(page, 'Shortlist Free').click()
  await expect(page.getByRole('article')).toHaveCount(0)
  await button(page, 'Show all plans').click()
  await expect(page.getByRole('article')).toHaveCount(5)
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

test('Five stars narrow to four, three, and two exact alternatives with joint leaders', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await pin(page, 'Base')
  for (const name of ['Base', 'Free', 'Reward', 'Export'])
    await button(page, 'Shortlist ' + name).click()
  await page.getByRole('tab', { name: /^Unpriced/ }).click()
  await button(page, 'Shortlist Managed').click()
  await button(page, 'Shortlist · 5').click()
  await button(page, 'Compare shortlisted plans').click()
  const pick = (name: string) =>
    page.getByRole('dialog').getByRole('checkbox', { name: new RegExp('^' + name + ' ') })
  for (const name of ['Base', 'Free', 'Reward', 'Managed']) await pick(name).check()
  await expect(pick('Export')).toBeDisabled()
  await button(page, 'Compare').click()
  const table = page.getByRole('table', { name: 'Shortlisted plans' })
  await expect(table.getByRole('columnheader')).toHaveCount(5)
  await expect(table.getByText('Equal lowest estimate')).toHaveCount(2)
  await expect(table).toContainText('$30.26 cost')
  await expect(table).not.toContainText('EXPORT1@EME')
  await button(page, 'Choose plans').click()
  await pick('Reward').uncheck()
  await button(page, 'Compare').click()
  await expect(table.getByRole('columnheader')).toHaveCount(4)
  await expect(
    table.getByRole('row', { name: /Yearly estimate/ }).getByText('Equal lowest estimate'),
  ).toHaveCount(2)
  await button(page, 'Choose plans').click()
  await pick('Free').uncheck()
  await button(page, 'Compare').click()
  await expect(page.getByRole('heading', { name: 'Head to head' })).toBeFocused()
  await expect(table).not.toContainText(/less over|Lowest estimate|Same cost/)
  await button(page, 'Back to shortlist').click()
  await expect(button(page, 'Shortlist · 5')).toBeVisible()
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

test('The third-ranked winter winner and its exact difference survive sorting and edits', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await button(page, 'Reward').click()
  const graph = page.getByRole('region', { name: 'Cost by season' })
  const plans = graph.getByRole('listitem')
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('Space')
  await expect(plans.nth(2)).toContainText('Reward')
  await expect(graph).toContainText('Reward costs $110.68 less than Export over winter')
  await page.getByRole('button', { name: /^Winter/ }).click()
  await expect(plans.first()).toContainText('Reward')
  await expect(graph).toContainText('$110.68 less')
  await expect(button(page, 'Reward')).toHaveAttribute('aria-expanded', 'true')
  await button(page, 'System settings').click()
  const limit = page.getByRole('spinbutton', { name: 'Grid export in kW' })
  await limit.fill('1')
  await limit.fill('10')
  await limit.fill('0')
  await expect(page.getByLabel('Plan features')).toContainText('$0.80 daily reward')
  await expect(page.getByRole('region', { name: 'Plan picks' }).locator('dd')).toHaveText([
    /Reward/,
    /Reward/,
    /Reward/,
  ])
  await expect(graph).not.toContainText('$110.68')
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

test('Exact ID, manual GST-inclusive prices, payment choices, and household use stay editable', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await button(page, 'Add my current plan').click()
  await page.getByRole('combobox', { name: 'Retailer' }).selectOption({ label: 'Example' })
  await button(page, 'Find by plan ID').click()
  const id = page.getByRole('textbox', { name: 'Exact plan ID' })
  await id.fill('BASE1')
  await expect(page.getByRole('dialog')).toContainText('No match')
  await id.fill('BASE1@EME')
  await page.getByRole('button', { name: /Use Base/ }).click()
  const row = page.getByRole('article', { name: 'Discount', exact: true })
  await expect(row).toContainText('$41.44 less')
  await button(page, 'Household settings').click()
  await page.getByRole('checkbox', { name: 'Use direct debit' }).uncheck()
  await expect(row).not.toContainText('$41.44 less')
  const winter = page.getByRole('slider', { name: /Winter consumption/ })
  await winter.fill('14.8')
  await page.getByRole('button', { name: /Change Current plan/i }).click()
  await button(page, 'Enter or edit rates').click()
  await expect(page.getByRole('dialog')).toContainText('Include GST in supply and buy rates.')
  await page.getByRole('textbox', { name: 'Daily supply' }).fill('1.25')
  await page.getByRole('textbox', { name: 'Ordinary rate' }).fill('30')
  await page.getByRole('textbox', { name: 'Solar feed-in' }).fill('0')
  await button(page, 'Use household rates').click()
  await expect(page.locator('.reference')).toContainText('My plan')
  await expect(page.getByRole('region', { name: 'Plan picks' })).toContainText(
    'vs your household rates',
  )
  await expect(winter).toHaveValue('14.8')
  await expect(page.getByRole('checkbox', { name: 'Use direct debit' })).not.toBeChecked()
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

test('Skipping the second winter timer favours Steady while the early rate stays listed', async ({
  page,
  site,
}) => {
  site.catalogue.clear()
  for (const [path, body] of await winterEdition()) site.catalogue.set(path, body)
  await enter(page, '5000', false, true)
  const picks = page.getByRole('region', { name: 'Plan picks' })
  await expect(picks).toContainText('Timed $4.57/day')
  await button(page, 'Open Timed details · Winter').click()
  const timed = page.getByRole('article', { name: 'Timed' })
  await expect(timed).toContainText('Midday only? Steady costs less.')
  await expect(timed.getByLabel('Charging instructions')).toContainText('3.66 kWh')
  await page.getByRole('radio', { name: 'Balanced' }).press('ArrowLeft')
  await expect(picks).toContainText('Steady $5.13/day')
  await expect(picks).toContainText('Close yearly estimates')
  await expect(picks).toContainText('$18.08 less than Timed')
  await expect(picks).toContainText('Household settings')
  await expect(timed).toContainText('$5.23')
  await expect(timed.locator('.track')).toContainText('04:00–06:00')
  await expect(timed.getByLabel('Charging instructions')).not.toContainText('Paid top-up')
})

test('Changing supply separates the stars, current plan, and edits before returning', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await pin(page, 'Base')
  await button(page, 'Shortlist Reward').click()
  await button(page, 'System settings').click()
  await page.getByRole('spinbutton', { name: 'Grid export in kW' }).fill('1')
  await expect(
    page.getByRole('region', { name: 'Plan picks' }).locator('dd').first(),
  ).toContainText('Reward')
  const code = page.getByRole('textbox', { name: 'Postcode' })
  await button(page, 'Change home').click()
  await code.fill('2113')
  await button(page, 'Compare plans').click()
  await page.getByRole('radio', { name: 'Ausgrid' }).check()
  await button(page, 'Compare plans').click()
  await expect(button(page, 'Add my current plan')).toBeVisible()
  await expect(page.getByRole('article')).not.toContainText(/Reward|Base/)
  await button(page, 'Change home').click()
  await code.fill('5000')
  await button(page, 'Compare plans').click()
  await expect(button(page, 'Shortlist · 1')).toBeVisible()
  await expect(page.locator('.reference')).toContainText('Base')
  await expect(
    page.getByRole('region', { name: 'Plan picks' }).locator('dd').first(),
  ).toContainText('Reward')
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

async function shortlist(page: Page, names: string[]) {
  await enter(page, '5000')
  for (const label of names) await button(page, 'Shortlist ' + label).click()
  await button(page, 'Shortlist · ' + names.length).click()
  const launch = button(page, 'Compare shortlisted plans')
  await expect(launch).toBeEnabled()
  return launch
}

test('Stars outside the shortlist leave the worker alone, even during an edit', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  const star = button(page, 'Shortlist Base')
  await expect(star).toBeVisible()
  await page.context().setOffline(true)
  const before = site.requests.length
  const messages = await page.evaluateHandle(() => {
    const send = Worker.prototype.postMessage
    const calls = { count: 0 }
    Worker.prototype.postMessage = function (message) {
      calls.count++
      send.call(this, message)
    }
    return calls
  })
  await star.click()
  await expect(button(page, 'Shortlist · 1')).toBeVisible()
  await star.click()
  await expect(star).toHaveAttribute('aria-pressed', 'false')
  expect(await messages.jsonValue()).toEqual({ count: 0 })

  const resume = await pauseNextComparison(page)
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(page.getByText('Updating comparison…')).toBeVisible()
  await star.click()
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  expect(await messages.jsonValue()).toEqual({ count: 0 })
  await resume()
  await expect(page.getByText('Comparison updated.')).toHaveCount(1)
  await button(page, 'Shortlist · 1').click()
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  expect(site.requests).toHaveLength(before)
})

test('Dragging stored solar offline sends only the settled percentage', async ({ page, site }) => {
  await enter(page, '5000')
  await button(page, 'Adjust preferences').click()
  await page.context().setOffline(true)
  const before = site.requests.length
  const slider = page.getByRole('slider', { name: 'Spare stored solar to sell' })
  const shares = await page.evaluateHandle(() => {
    const send = Worker.prototype.postMessage
    const values: number[] = []
    Worker.prototype.postMessage = function (message) {
      const { exportPair, saleSharePercent } = message.staticVisit.query
      if (!exportPair) values.push(saleSharePercent)
      send.call(this, message)
    }
    return values
  })
  await slider.evaluate(async (input: HTMLInputElement) => {
    for (const share of [49, 42, 30, 16, 7, 0]) {
      input.valueAsNumber = share
      input.dispatchEvent(new Event('input', { bubbles: true }))
      // Let the page react to every step without waiting for the worker.
      await Promise.resolve()
    }
  })
  await expect(slider).toHaveAttribute('aria-valuetext', 'Off, 0%')
  await expect(page.getByText('Comparison updated.')).toHaveCount(1)
  expect(await shares.jsonValue()).toEqual([0])
  expect(site.requests).toHaveLength(before)
})

test('Offline edits show progress until restored or applied', async ({ page, site }) => {
  await enter(page, '5000')
  const rates = page.getByRole('combobox', { name: 'Usage rates' })
  await expect(rates).toBeVisible()
  await page.context().setOffline(true)
  const before = site.requests.length
  const progress = page.getByRole('status').filter({ hasText: 'Updating comparison…' })
  const routine = page.getByRole('radio', { name: 'Set and forget' })

  const releaseRates = await pauseNextComparison(page)
  await rates.selectOption('single')
  await expect(progress).toBeInViewport()
  await expect(progress).toHaveCSS('opacity', '1')
  await rates.selectOption('any')
  await expect(progress).toHaveCount(0)
  await releaseRates()

  const releaseRoutine = await pauseNextComparison(page)
  await routine.press('Space')
  await expect(progress).toBeInViewport()
  await expect(progress).toHaveCSS('opacity', '1')
  await expect(routine).toBeFocused()
  await releaseRoutine()
  await expect(page.getByRole('status').filter({ hasText: 'Comparison updated.' })).toHaveCount(1)
  await expect(progress).toHaveCount(0)
  await expect(routine).toBeChecked()
  expect(site.requests).toHaveLength(before)
})

test('Opening a plan shows the details without a routine loading message', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  const base = button(page, 'Base')
  await expect(base).toBeVisible()
  const resume = await pauseNextComparison(page)
  await base.click()
  try {
    await expect(button(page, 'Calculations')).toBeVisible()
    await expect(page.getByText('Comparing battery routines…')).toHaveCount(0)
  } finally {
    await resume()
  }
  expect(page.url()).toContain(site.url)
})

test('The pair heading keeps focus while the exact selection is loading', async ({
  page,
  site,
}) => {
  const launch = await shortlist(page, ['Reward', 'Export'])
  const resume = await pauseNextComparison(page)
  await launch.press('Enter')
  const heading = page.getByRole('heading', { name: 'Head to head' })
  try {
    await expect(heading).toBeFocused()
    await expect(page.getByText('Comparing selected plans…')).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
  } finally {
    await resume()
  }
  await expect(page.getByRole('table')).toContainText('$343.13 less')
  await expect(heading).toBeFocused()
  await expect(page.getByText('Comparing selected plans…')).toHaveCount(0)
  await accessible(page)
  await button(page, 'Back to shortlist').press('Enter')
  await expect(launch).toBeEnabled()
  await expect(launch).toBeFocused()
  expect(page.url()).toContain(site.url)
})

test('The shortlist restarts at the first pair after returning or choosing plans', async ({
  page,
  site,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const launch = await shortlist(page, ['Reward', 'Export', 'Base'])
  if (info.project.use.hasTouch) await launch.tap()
  else await launch.press('Enter')
  const next = button(page, 'Next plan')
  const previous = button(page, 'Previous plan')
  const columns = page.getByRole('columnheader')
  async function visiblePair(first: number) {
    await expect(page.getByText('Plans ' + first + '–' + (first + 1) + ' of 3')).toBeVisible()
    await expect(previous).toBeEnabled({ enabled: first === 2 })
    await expect(next).toBeEnabled({ enabled: first === 1 })
    for (const i of [first, first + 1]) await expect(columns.nth(i)).toBeInViewport({ ratio: 0.98 })
  }
  await visiblePair(1)
  await next.click()
  await visiblePair(2)
  const rates = page.getByRole('combobox', { name: 'Usage rates' })
  await expect(rates).toHaveCount(0)
  await button(page, 'Back to shortlist').click()
  await rates.selectOption('single')
  await expect(launch).toHaveCount(0)
  await rates.selectOption('any')
  await expect(launch).toBeEnabled()
  await launch.click()
  await visiblePair(1)
  await next.click()
  await visiblePair(2)
  await button(page, 'Choose plans').click()
  await page.getByRole('checkbox', { name: /^Reward / }).uncheck()
  await button(page, 'Compare').click()
  await expect(columns).toHaveCount(3)
  await expect(next).toHaveCount(0)
  await expect(columns.nth(1)).toContainText('Export')
  await expect(columns.nth(2)).toContainText('Base')
  await button(page, 'Choose plans').click()
  await page.getByRole('checkbox', { name: /^Reward / }).check()
  await button(page, 'Compare').click()
  await visiblePair(1)
  expect(page.url()).toContain(site.url)
})
