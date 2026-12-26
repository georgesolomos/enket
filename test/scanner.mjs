// Optional local check of the standalone P8a comparison. No network or archive.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ chromiumSandbox: true })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route(/^https?:/, (route) => route.abort())
  await page.goto(new URL('../design/household.html', import.meta.url).href)
  const el = (selector) => page.locator(selector)
  const read = (selector) => el(selector).innerText()
  const pick = (id, value) => el('#' + id).selectOption(value)
  const set = (id, value) => el('#' + id).fill(String(value))
  const matches = async (selector, pattern) => assert.match(await read(selector), pattern)
  const filter = (key) => el('[data-filter="' + key + '"]').click()
  const reset = () => el('#reset').click()

  assert.equal(await el('#solar').inputValue(), '10')
  assert.equal(await el('#battery').inputValue(), '32')
  assert.equal(await el('#current').inputValue(), 'hero')
  // Summer cost in cents. The $1/day reward applies on 85% of days.
  // ZEROHERO = 203.5 + 28.6 - 85 - 10x. SolarMax = 171.996 + 29.392 - 30 - 15x.
  await matches('#verdict', /\$249 with SolarMax/)
  await matches('#verdict', /Free 4/)
  await matches('#season-note', /\$244/)
  await matches('#cross-note', /4\.86 kWh/)
  await matches('#cross-note', /SolarMax costs \$0\.36 less/)
  assert.equal(await el('.track').count(), 8)
  await el('[data-plan="ovo"]').click()
  await matches('#detail-ovo', /1¢ retailer/)
  await matches('#detail-ovo', /9\.2 kWh in/)
  await el('[data-plan="max"]').click()
  await matches('#detail-max', /6\.9 kWh in/)
  await matches('#detail-max', /6\.23 kWh available/)
  await set('summer', 4)
  await matches('#cross-note', /ZEROHERO costs/)
  await el('#graph').press('ArrowRight')
  assert.equal(await el('#summer').inputValue(), '4.5')
  const bounds = await el('#curve').boundingBox()
  await page.mouse.click(bounds.x + bounds.width * 0.8, bounds.y + bounds.height * 0.5)
  assert.ok(Number(await el('#summer').inputValue()) > 5)
  await matches('#cross-note', /SolarMax costs/)
  await pick('curve-season', 'winter')
  await matches('#cross-note', /throughout the tested range/)
  await el('#sales').uncheck()
  assert.equal(await el('#curve').count(), 0)
  await matches('#cross-note', /Enable/)
  await reset()
  await el('#rewards').uncheck()
  await matches('#cross-note', /throughout the tested range/)
  await el('#grid').uncheck()
  await el('[data-plan="max"]').click()
  await matches('#detail-max', /0 kWh in/)
  await reset()
  await filter('free')
  await filter('vpp')
  assert.equal(await el('.plan').count(), 3) // Current plan stays pinned
  await matches('#verdict', /\$249 with SolarMax/)
  await pick('current', 'flat')
  await matches('#review', /membership needs checking/)
  await el('#show').click()
  await matches('#rows', /Check VPP/)
  assert.equal(await el('.bar-row').count(), 3)
  await el('#clear').click()
  await pick('current', 'none')
  await matches('#annual', /Cost/)
  await filter('saved')
  await matches('#rows', /Star a plan/)
  await el('#clear').click()
  await el('[data-star="ovo"]').click()
  await filter('saved')
  assert.equal(await el('.plan').count(), 1)
  await el('#clear').click()

  await pick('current', 'new')
  await el('#cancel').click()
  assert.equal(await el('#current').inputValue(), 'none')
  await pick('current', 'new')
  for (const [key, value] of Object.entries({
    title: 'Local <b>rate</b>',
    supply: '100',
    day: '30',
    fit: '5',
  }))
    await el('#custom [name="' + key + '"]').fill(value)
  await el('#custom .primary').click()
  assert.equal(await el('.baseline .name').textContent(), 'Local <b>rate</b>')
  // $1 + 0.5 × 30¢ − (6 + 12) × 5¢ = 25¢
  await matches('.baseline', /\$0\.25/)
  await el('#edit').click()
  await el('#custom [name="sale"]').fill('15')
  await el('#custom .primary').click()
  await matches('.baseline', /−\$0\.95/)
  await matches('#cross-note', /throughout the tested range/)
  await reset()
  await set('battery', 0)
  await matches('#review', /requires solar and a battery/)
  assert.equal(await el('#curve').count(), 0)
  await set('solar', '')
  assert.ok(await el('#error').isVisible())
  assert.equal(await el('#verdict').isVisible(), false)
  await reset()
  for (const width of [1280, 1024, 791, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 820 })
    const layout = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.tracks')].map((el) => el.getBoundingClientRect())
      const axis = document.querySelector('.axis').getBoundingClientRect()
      const ticks = [...document.querySelectorAll('.axis span')]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width)
      return [
        document.body.scrollWidth <= innerWidth,
        rows.every((r) => r.x === axis.x && r.width === axis.width),
        ticks.every((r, i) => !i || r.left >= ticks[i - 1].right),
        [...document.querySelectorAll('.band')].every((el) => el.scrollWidth <= el.clientWidth + 1),
      ]
    })
    assert.ok(layout.every(Boolean), width + ' px ' + layout)
  }
  assert.deepEqual(errors, [])
  console.log(
    'Scanner passed seasonal costs, crossovers, custom baseline, assumptions, filters and layouts.',
  )
} finally {
  await browser.close()
}
