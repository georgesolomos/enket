import { test, expect, type Page } from '@playwright/test'
import { open, accessible, textSizes } from './fixture.ts'

async function layout(page: Page) {
  const issues = await page.evaluate(() => {
    const problems: string[] = []
    const width = document.documentElement.clientWidth
    if (document.documentElement.scrollWidth > width) problems.push('horizontal scrolling')
    const bounds = (selector: string) =>
      Array.from(document.querySelectorAll(selector), (e) => e.getBoundingClientRect()).filter(
        (r) => r.width,
      )
    const [axis] = bounds('.axis')
    const rails = bounds('.rail')
    for (const rail of rails) {
      if (!axis || Math.abs(rail.left - axis.left) > 1 || Math.abs(rail.right - axis.right) > 1)
        problems.push('misaligned time scale')
    }
    let end = 0
    for (const tick of bounds('.axis span')) {
      if (!axis || tick.bottom > axis.bottom + 1 || tick.left < end)
        problems.push('overlapping clock labels')
      end = tick.right
    }
    for (const label of document.querySelectorAll('label,.band,button,dd,.detail')) {
      if (label.clientWidth && label.scrollWidth > label.clientWidth + 1)
        problems.push(label.textContent?.trim() ?? 'overflow')
    }
    const balanced = document.querySelector('label:has(input[value="balanced"])')
    if (
      balanced &&
      balanced.clientHeight > 3 * parseFloat(getComputedStyle(document.documentElement).fontSize)
    )
      problems.push('split Balanced label')
    return problems
  })
  expect(issues).toEqual([])
}

test('Supply fits the original plan target alongside the star and current plan label', async ({
  page,
}, info) => {
  const phone = info.project.name === 'phone'
  const offline = await open(
    page,
    phone ? 'plan-comparison--against-current' : 'plan-comparison--winter',
  )
  const name = phone ? 'Sun Saver' : 'Timed'
  const plan = page.getByRole('article', { name, exact: true })
  const identity = plan.locator('.identity')
  const trigger = identity.getByRole('button', { name, exact: true })
  await expect(trigger).toHaveAccessibleDescription(/^Supply \$/)
  if (phone) {
    await page.setViewportSize({ width: 320, height: 844 })
    await expect(identity.getByText('Current plan', { exact: true })).toBeVisible()
  }
  // The 44 px target already set the height before supply was shown.
  await expect(trigger).toHaveCSS('height', '44px')
  await expect(identity).toHaveCSS('height', '44px')
  if (phone) {
    await page.locator('html').evaluate((root) => {
      root.style.fontSize = '32px'
    })
    await expect(identity.locator('.supply')).toHaveCSS('height', '26px')
  }
  offline()
})

test('Solar · annual and seasonal picks follow the routine while buy and sell rates stay fixed', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--solar-and-battery')
  const summary = page.getByRole('region', { name: 'Plan picks' })
  const picks = summary.locator('dd')
  await expect(picks).toHaveCount(3)
  await expect(picks.nth(0)).toContainText('Sun Saver −$142.54/year')
  await expect(picks.nth(1)).toContainText('Sun Saver −$1.89/day')
  await expect(picks.nth(2)).toContainText('Sun Saver $1.10/day')
  await summary.getByRole('button', { name: /Sun Saver details · Winter/ }).click()
  const sun = page.getByRole('article', { name: 'Sun Saver' })
  await expect(sun.getByLabel('Charging instructions')).toContainText(
    'Charge 9.9 kWh at 11:00–15:00',
  )
  await sun.getByRole('button', { name: 'Sun Saver', exact: true }).click()
  const plan = page.getByRole('article', { name: 'Evening Boost' })
  await expect(plan.locator('.supply')).toHaveText('Supply $1.50/day')
  await expect(plan.locator('.tier span:visible')).toHaveText([/^(26¢ → 4¢|26→4)\*$/, '15 kWh'])
  const costs = plan.getByRole('group', { name: 'Indicative costs' })
  await expect(costs.locator('strong')).toHaveText(['−$1.86', '$1.50', '−$64.85'])
  await expect(costs.locator('small')).toHaveText(['Credit', 'Credit'])
  await expect(plan.locator('.track strong')).toHaveText(['Buy', 'Sell'])
  await expect(plan.locator('.free')).toContainText('Free 24 kWh')
  await expect(plan.locator('.low')).toHaveAttribute('title', /00:00–06:00 · 22¢/)
  await expect(plan.locator('.peak')).toHaveAttribute('title', /16:00–20:00 · 54¢/)
  await expect(plan.locator('.boost')).toHaveAttribute(
    'title',
    /18:00–21:00 · 26¢.*15 kWh, then 4¢/,
  )
  const colours = await plan
    .locator('.band')
    .evaluateAll((bands) => new Set(bands.map((b) => getComputedStyle(b).backgroundColor)).size)
  expect(colours).toBe(5)
  await layout(page)
  await accessible(page)
  await page.getByRole('radio', { name: 'Balanced' }).press('ArrowRight')
  await expect(picks.first()).toContainText('Evening Boost −$352.18/year')
  await expect(picks.nth(2)).toContainText('Sun Saver $1.10/day')
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(picks.nth(1)).toContainText('Sun Saver −$1.89/day')
  await expect(summary.getByRole('note')).toHaveCount(0)
  await expect(plan.locator('.boost')).toBeVisible()
  await expect(plan).toContainText('Evening sales are off.')
  const key = page.getByRole('group', { name: 'Price legend' })
  await expect(key).toContainText('Export boost')
  const caption = page.getByText('Negative totals are credits.')
  await expect(caption).toHaveText(
    '* Higher rate for eligible stored solar only. Negative totals are credits.',
  )
  await page.getByRole('button', { name: 'Shortlist Sun Saver' }).click()
  const filter = page.getByRole('button', { name: 'Shortlist · 1' })
  await filter.click()
  await expect(key).not.toContainText(/Peak|Export boost/)
  await expect(caption).toHaveText('Negative totals are credits.')
  await expect(key).toContainText('Free')
  await filter.click()
  await expect(key).toContainText('Export boost')
  offline()
})

test('Winter · changing the routine updates the pick, costs and early charge together', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--winter')
  const summary = page.getByRole('region', { name: 'Plan picks' })
  const timed = page.getByRole('article', { name: 'Timed' })
  await expect(summary).toContainText('Timed $4.57/day')
  const expand = timed.getByRole('button', { name: 'Timed', exact: true })
  await expand.press('Enter')
  await expect(timed).toContainText('Midday only? Steady costs less.')
  await expect(timed).toContainText('5.2 kWh')
  await expect(summary.getByRole('note')).toHaveCount(0)
  await expect(timed).toContainText('18.8 kWh of the shared 24 kWh')
  await expect(summary.getByRole('definition').nth(1)).toContainText('$2.07/day')
  await expect(summary).toContainText('Equal lowest cost')
  await expect(timed).toContainText('3.66 kWh')
  await expect(timed.locator('.track')).toHaveCount(1)
  await expect(timed).toMatchAriaSnapshot(`- article "Timed":
    - text: /04:00–06:00.*32.55¢/`)
  await layout(page)
  await expect(expand).toBeFocused()
  await expect(timed.getByRole('button', { name: 'Calculations' })).toBeVisible()
  const balanced = page.getByRole('radio', { name: 'Balanced' })
  await balanced.press('ArrowLeft')
  await expect(page.getByRole('radio', { name: 'Set and forget' })).toBeFocused()
  await expect(summary).toContainText('Steady $5.13/day')
  await summary.getByRole('button', { name: /Steady details · Winter/ }).click()
  const steady = page.getByRole('article', { name: 'Steady' })
  await expect(steady.getByLabel('Charging instructions')).toContainText(
    'Winter charging with Steady',
  )
  await expect(steady.getByLabel('Charging instructions')).not.toContainText('Paid top-up')
  await expect(steady).toContainText('A second timer puts Timed ahead.')
  await page.getByRole('radio', { name: 'Set and forget' }).focus()
  await expect(summary).not.toContainText('04:00')
  await expect(timed.getByRole('definition').nth(1)).toHaveText('$5.23')
  await expect(expand).toHaveAttribute('aria-expanded', 'true')
  // The timer is off. The listed price is unchanged.
  await expect(timed.locator('.track')).toContainText('04:00–06:00')
  await expect(timed.getByText(/Paid top-up/)).toHaveCount(0)
  await accessible(page)
  await page.keyboard.press('ArrowRight')
  await expect(balanced).toBeFocused()
  await expect(timed.getByLabel('Charging instructions')).toContainText('04:00–06:00')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText(/Without solar to sell/)).toBeVisible()
  await expect(summary).toContainText('Timed $4.57/day')
  offline()
})

test('Disputed · keep useful hours and withhold prices, even when starred', async ({ page }) => {
  const offline = await open(page, 'plan-comparison--disputed-timer')
  const main = page.getByRole('main')
  await expect(main).toContainText('11:00–14:00')
  await expect(main).toContainText('13.3 kWh')
  await expect(main).toContainText('Price disputed')
  await expect(main).toContainText('No confirmed free allowance')
  await page.getByRole('button', { name: 'Shortlist TIMER' }).press('Space')
  await page.getByRole('button', { name: /Shortlist · 1/ }).press('Enter')
  await page.getByRole('button', { name: 'TIMER', exact: true }).click()
  await expect(page.getByText(/without a unit/)).toBeVisible()
  await expect(main).toContainText('What is the price per kWh and the shared daily limit?')
  await expect(main).not.toContainText(/\$|¢|Winter pick/)
  await accessible(page)
  await layout(page)
  await page.getByRole('button', { name: 'Shortlist TIMER' }).press('Space')
  await expect(page.getByRole('button', { name: /Shortlist · 0/ })).toBeFocused()
  await expect(page.getByRole('group', { name: 'Price legend' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Show all plans' }).press('Enter')
  await expect(page.getByRole('article')).toBeVisible()
  offline()
})

for (const story of [
  'solar-and-battery',
  'winter',
  'disputed-timer',
  'against-current',
  'quick-filters',
  'payment-discounts',
]) {
  test(story + ' · narrow and double-size type', async ({ page }, info) => {
    const phone = info.project.name === 'phone'
    const offline = await open(page, 'plan-comparison--' + story, phone)
    await page.getByRole('article').first().getByRole('button', { expanded: false }).click()
    for (const width of [320, 390, 768, 900]) {
      await page.setViewportSize({ width, height: 844 })
      for (const size of textSizes(phone)) {
        await test.step(`${width}px at ${size.px}px with ${size.family || 'default font'}`, async () => {
          await page.locator('#storybook-root > .enket').evaluate((root, { px, family }) => {
            document.documentElement.style.fontSize = px + 'px'
            root.style.fontFamily = family
          }, size)
          await layout(page)
        })
      }
    }
    offline()
  })
}

test('An overnight purchase spans both ends of the day and reads as one period', async ({
  page,
}) => {
  const offline = await open(page, 'components-timeline--across-midnight')
  const track = page.locator('.track').first()
  await expect(track).toMatchAriaSnapshot('- text: /21:00–05:00.*22¢/')
  const segments = await track.locator('.band').evaluateAll((bands) =>
    bands.map((b) => {
      const rail = b.parentElement!.getBoundingClientRect()
      const band = b.getBoundingClientRect()
      return [band.left, band.right].map((x) => Math.round((24 * (x - rail.left)) / rail.width))
    }),
  )
  expect(segments).toEqual([
    [0, 5],
    [21, 24],
  ])
  offline()
})

test('The routine control has a visible keyboard selection', async ({ page }) => {
  const offline = await open(page, 'components-routine-choice--balanced')
  const selected = page.getByRole('radio', { name: 'Balanced' })
  await expect(selected).toBeChecked()
  await selected.press('ArrowLeft')
  await expect(page.getByRole('radio', { name: 'Set and forget' })).toBeChecked()
  await expect(page.locator('label:has(input:checked)')).toHaveCSS('outline-style', 'solid')
  offline()
})

test('Shortlist · keep stars independent from filtering and expanding a plan', async ({
  page,
}, info) => {
  const offline = await open(page, 'plan-comparison--winter')
  const timed = page.getByRole('article', { name: 'Timed' })
  const steady = page.getByRole('article', { name: 'Steady' })
  const star = timed.getByRole('button', { name: 'Shortlist Timed' })
  if (info.project.use.hasTouch) await star.tap()
  else await star.click()
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await expect(timed.getByText('Shortlisted', { exact: true })).toBeVisible()
  await expect(timed.getByRole('button', { name: 'Shortlist Timed' })).toHaveCount(1)
  await expect(steady.getByText('Shortlisted', { exact: true })).toHaveCount(0)
  await expect(timed.getByRole('button', { name: 'Timed', exact: true })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  await expect(steady.getByRole('button', { name: 'Shortlist Steady' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  const filter = page.getByRole('button', { name: 'Shortlist · 1' })
  await expect(filter).toHaveAttribute('aria-pressed', 'false')
  await filter.press('Enter')
  await expect(steady).toHaveCount(0)
  await expect(star).toBeVisible()
  await filter.press('Space')
  await expect(steady).toBeVisible()
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await steady.getByRole('button', { name: 'Shortlist Steady' }).press('Space')
  await page.getByRole('button', { name: 'Shortlist · 2' }).press('Space')
  await star.press('Space')
  await expect(filter).toBeFocused()
  await expect(filter).toHaveAttribute('aria-pressed', 'true')
  await expect(timed).toHaveCount(0)
  await expect(steady).toBeVisible()
  offline()
})
