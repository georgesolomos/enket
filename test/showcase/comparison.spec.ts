import { test, expect, type Page } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import axe from 'axe-core'

const origin = 'https://showcase.test'
const root = '.enket/storybook'
const files = new Set(readdirSync(root, { recursive: true, encoding: 'utf8' }))
const font = 'node_modules/@fontsource-variable/nunito-sans'

async function open(page: Page, story: string, fallback = false) {
  const requests: string[] = []
  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  await page.route('**/*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const file = url.pathname.slice(1)
    requests.push(file)
    if (url.origin !== origin || request.method() !== 'GET' || !files.has(file)) {
      failures.push(request.url())
      return route.abort()
    }
    if (fallback && file.endsWith('.woff2')) return route.abort()
    return route.fulfill({ path: root + '/' + file })
  })
  await page.goto(origin + '/iframe.html?viewMode=story&id=' + story)
  await expect(page.locator('#storybook-root > :visible').first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const fonts = requests.filter((f) => f.startsWith('assets/') && f.endsWith('.woff2'))
  expect(fonts).toHaveLength(1)
  expect(readFileSync(root + '/' + fonts[0])).toEqual(
    readFileSync(font + '/files/nunito-sans-latin-wght-normal.woff2'),
  )
  expect(readFileSync(root + '/nunito-sans-OFL.txt', 'utf8')).toBe(
    readFileSync(font + '/LICENSE', 'utf8'),
  )
  expect(await page.evaluate(() => document.fonts.check('700 16px "Enket Nunito Sans"'))).toBe(
    !fallback,
  )
  expect(failures).toEqual([])
  const count = requests.length
  await page.context().setOffline(true)
  return () => {
    expect(failures).toEqual([])
    expect(requests).toHaveLength(count)
  }
}

async function accessible(page: Page) {
  await page.evaluate(axe.source)
  const violations = await page.evaluate(async () => {
    const result = await axe.run(document.querySelector('.enket')!, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    })
    return result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
  })
  expect(violations).toEqual([])
}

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

test('Solar · annual and seasonal picks follow the routine while buy and sell rates stay fixed', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--solar-and-battery')
  const summary = page.getByRole('region', { name: 'Plan picks and charging' })
  const picks = summary.locator('dd')
  await expect(picks).toHaveCount(3)
  await expect(picks.nth(0)).toContainText('Sun Saver −$142.54 per year')
  await expect(picks.nth(1)).toContainText('Evening Boost −$1.99/day')
  await expect(picks.nth(2)).toContainText('Sun Saver $1.10/day')
  await expect(summary.getByLabel('Charging instructions')).toContainText(
    'Charge 9.9 kWh at 11:00–15:00',
  )
  const plan = page.getByRole('article', { name: 'Evening Boost' })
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
  await expect(picks.first()).toContainText('Evening Boost −$352.18 per year')
  await expect(picks.nth(2)).toContainText('Sun Saver $1.10/day')
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(picks.nth(1)).toContainText('Sun Saver −$1.89/day')
  await expect(plan.locator('.boost')).toBeVisible()
  await expect(plan).toContainText('Evening sales are off.')
  offline()
})

test('Winter · changing the routine updates the pick, costs and early charge together', async ({
  page,
}) => {
  const offline = await open(page, 'plan-comparison--winter')
  const summary = page.getByRole('region', { name: 'Plan picks and charging' })
  const timed = page.getByRole('article', { name: 'Timed' })
  await expect(summary).toContainText('Timed $4.57/day')
  await expect(summary).toContainText('Midday only? Steady costs less.')
  await expect(summary).toContainText('5.2 kWh')
  await expect(summary).toContainText('Ask your retailer')
  await expect(summary).toContainText('18.8 kWh of the shared 24 kWh')
  await expect(summary).toContainText('Tie $2.07/day')
  await expect(summary).toContainText('3.66 kWh')
  await expect(timed.locator('.track')).toHaveCount(1)
  await expect(timed).toMatchAriaSnapshot(`- article "Timed":
    - text: /04:00–06:00.*29.59¢/`)
  await layout(page)
  const expand = timed.getByRole('button', { name: 'Timed', exact: true })
  await expand.press('Enter')
  await expect(expand).toBeFocused()
  await expect(timed.getByText('How we worked this out')).toBeVisible()
  const balanced = page.getByRole('radio', { name: 'Balanced' })
  await balanced.press('ArrowLeft')
  await expect(page.getByRole('radio', { name: 'Set and forget' })).toBeFocused()
  await expect(summary).toContainText('Steady $5.13/day')
  await expect(summary).toContainText('A second timer puts Timed ahead.')
  await expect(summary).not.toContainText('04:00')
  await expect(timed).toContainText('$5.23')
  await expect(expand).toHaveAttribute('aria-expanded', 'true')
  // The timer is off. The listed price is unchanged.
  await expect(timed.locator('.track')).toContainText('04:00–06:00')
  await expect(timed.getByText(/Paid top-up/)).toHaveCount(0)
  await accessible(page)
  await page.keyboard.press('ArrowRight')
  await expect(balanced).toBeFocused()
  await expect(summary).toContainText('04:00–06:00')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText(/Without solar to sell/)).toBeVisible()
  await expect(summary).toContainText('Timed $4.57/day')
  offline()
})

test('Disputed · keep useful hours and withhold prices, even when starred', async ({ page }) => {
  const offline = await open(page, 'plan-comparison--disputed-timer')
  const main = page.getByRole('main')
  await expect(main).toContainText('11:00–14:00')
  await expect(main).toContainText('3.9 kWh')
  await expect(main).toContainText('Price disputed')
  await expect(main).toContainText('No confirmed free allowance')
  await page.getByRole('button', { name: 'Shortlist TIMER' }).press('Space')
  await page.getByRole('button', { name: /Shortlist · 1/ }).press('Enter')
  await page.getByRole('button', { name: 'TIMER', exact: true }).click()
  await expect(page.getByText(/without a unit/)).toBeVisible()
  await expect(main).not.toContainText(/\$|¢|Winter pick/)
  await accessible(page)
  await layout(page)
  await page.getByRole('button', { name: 'Shortlist TIMER' }).press('Space')
  await expect(page.getByRole('button', { name: /Shortlist · 0/ })).toBeFocused()
  await page.getByRole('button', { name: 'Show all plans' }).press('Enter')
  await expect(page.getByRole('article')).toBeVisible()
  offline()
})

for (const story of ['solar-and-battery', 'winter', 'disputed-timer']) {
  test(story + ' · narrow and double-size type', async ({ page }, info) => {
    const offline = await open(page, 'plan-comparison--' + story, info.project.name === 'phone')
    await page.getByRole('article').first().getByRole('button', { expanded: false }).click()
    for (const width of [320, 390, 768, 900]) {
      await page.setViewportSize({ width, height: 844 })
      for (const size of [16, 32]) {
        await page.evaluate((px) => {
          document.documentElement.style.fontSize = px + 'px'
        }, size)
        await layout(page)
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
