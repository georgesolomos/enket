// Optional local check of the standalone P8a comparison. No network or archive.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ chromiumSandbox: true })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(3500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route(/^https?:/, (route) => {
    errors.push(route.request().url())
    return route.abort()
  })
  await page.goto(new URL('../design/household.html', import.meta.url).href)
  const el = (selector) => page.locator(selector)
  const read = (selector) => el(selector).innerText()
  const pick = (id, value) => el('#' + id).selectOption(value)
  const set = (id, value) => el('#' + id).fill(String(value))
  const matches = async (selector, pattern) => assert.match(await read(selector), pattern)
  const filter = (key) => el('[data-filter="' + key + '"]').click()
  const reset = () => el('#reset').click()

  const click = (id) => el('#' + id).click()
  const answer = (name, yes) => el(`[name="${name}"][value="${yes ? 'yes' : 'no'}"]`).check()
  const summary = el('#adjust summary')
  async function openAssumptions(fromTable = false) {
    assert.ok(await el('#ranges').isHidden())
    if (fromTable) await summary.click()
    else await el('#archive a[href="#adjust"]').click()
    await el('#ranges').waitFor({ state: 'visible' })
    assert.ok(await el('#adjust summary').evaluate((node) => node === document.activeElement))
  }
  const submit = () => el('#home button').click()
  async function enter(solar, battery) {
    await set('postcode', '5000')
    await answer('panels', solar)
    await answer('storage', battery)
    await submit()
    assert.ok(await el('#results').isVisible())
  }
  async function choose(retailer, id) {
    await click('edit')
    await pick('retailer', retailer)
    await el(`[data-use="${id}"]`).click()
  }
  const noReference = async () => {
    assert.equal(await el('.baseline').count(), 0)
    await matches('#edit', /Add my current plan/)
    await matches('#annual', /Cost/)
    assert.doesNotMatch(await read('#results'), /Save \$|annual saving/i)
  }
  const blank = async () => {
    assert.equal(await el('#postcode').inputValue(), '')
    assert.equal(await el('#home :checked').count(), 0)
    for (const selector of ['#entry-solar', '#entry-battery']) {
      assert.ok(await el(selector).isHidden())
      assert.equal(await el(selector).inputValue(), '')
    }
    assert.ok(await el('#results').isHidden())
  }

  const strategy = (value) => el(`[data-strategy="${value}"]`).click()
  const monthly = readFileSync(
    new URL('../design/solar-kwh-per-kw-day.csv', import.meta.url),
    'utf8',
  )
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => Number(r.split(',')[1]))
  assert.deepEqual(await page.evaluate(() => guide.adelaide), monthly)
  await blank()
  for (const invalid of ['', '500', '5e03', '50000', '5000 / 5001']) {
    await set('postcode', invalid)
    await submit()
    await matches('#entry-error', /four-digit/)
    assert.ok(await el('#results').isHidden())
  }
  await set('postcode', '0800')
  await submit()
  await matches('#entry-error', /doesn’t cover 0800/)
  assert.ok(await el('#results').isHidden())
  await click('example')
  await matches('#place', /Adelaide example/)
  await noReference()
  await click('change')
  assert.equal(await el('#postcode').inputValue(), '0800')
  await reset()
  await blank()
  await set('postcode', '5000')
  await submit()
  await matches('#entry-error', /solar/)
  await answer('panels', true)
  assert.ok(await el('#entry-solar').isVisible())
  assert.ok(await el('#entry-battery').isHidden())
  await submit()
  await matches('#entry-error', /battery/)
  await answer('storage', true)
  await submit()
  await noReference()
  await matches('#summary', /10 kW solar .* 32 kWh battery/)
  await matches('#verdict', /SolarMax .*−\$1\.01\/day/)
  await matches('#verdict', /3\.06 kWh of free charging/)
  const freeLabels = async () =>
    el('.band.free').evaluateAll((bands) =>
      bands.map((band) => band.innerText.replace(/\s+/g, ' ')),
    )
  assert.deepEqual(await freeLabels(), ['Free* 50kWh', 'Free 50kWh', 'Free* 24kWh'])
  for (const [i, terms] of [
    /50 kWh .*28-day rule/,
    /50 kWh .*First daily tier/,
    /24 kWh .*fair-use threshold/,
  ].entries()) {
    const band = el('.band.free').nth(i)
    assert.match(await band.getAttribute('title'), terms)
    assert.match(await band.locator('..').getAttribute('aria-label'), terms)
  }
  // Check each monthly example before weighting. The first night and
  // evening together need 12 kWh delivered, not 12 kWh into the charger.
  const { october, winter, small, capped, noFree, weakPremium } = await page.evaluate(() => {
    const s = settings()
    const sunny = s.days.summer.samples[0]
    const run = (id, f, opts = s) => guide.day(byId(id), opts, f, 1)
    const dark = guide.season({ ...s, cloudy: 0 }, 'winter').samples[0]
    const limited = guide.season({ ...s, inverter: 5 }, 'summer').samples[0]
    const constrained = guide.season({ ...s, exportLimit: 1.5 }, 'summer').samples[0]
    const manual = {
      ...byId('flat'),
      sell: [
        [0, 10],
        [18, 11],
      ],
    }
    return {
      october: { ...sunny, ...run('max', sunny) },
      winter: ['max', 'ovo', 'flat'].map((id) => run(id, dark)),
      small: run('hero', limited),
      capped: run('max', constrained),
      noFree: run('ovo', dark, { ...s, free: false }),
      weakPremium: guide.day(manual, s, sunny, 1),
    }
  })
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, String(actual))
  near(october.production, 49.5)
  near(october.sold, 16.5)
  near(october.production, october.direct + (12 + october.sold) / 0.95 ** 2 + october.daytimeKWh)
  near(october.net, 156.36 * 1.1 - 15 * 16.5 - 5 * october.daytimeKWh)
  near(winter[0].inWindow, 3.9)
  near(winter[0].outside, 8 / 0.95 ** 2 - 3.9)
  near(winter[1].freeHouse + winter[1].inWindow, 24)
  near(winter[1].inWindow, 5.2)
  near(winter[2].outside, 0)
  near(noFree.inWindow, 0)
  near(noFree.freeHouse, 18.8)
  near(small.sold, 11) // 3 + 3 + 5 kWh after evening demand
  near(capped.sold, 4.5)
  near(weakPremium.sold, 0) // 11¢ after storage losses is worse than 10¢ directly.
  assert.equal(await el('[data-strategy=balanced]').getAttribute('aria-pressed'), 'true')
  assert.equal(await el('.plan').count(), 4)
  await openAssumptions()
  await set('solar', 5)
  await matches('#cross-note', /1\.6 kWh/)
  await set('battery', 0)
  assert.ok(await el('#error').isVisible())
  assert.ok(await el('#verdict').isHidden())
  assert.ok(await el('#battery').isVisible())
  await set('solar', '')
  await set('battery', '')
  await matches('#cross-note', /SolarMax costs less throughout/)
  await click('edit')
  await pick('retailer', 'GloBird')
  await set('query', 'missing')
  await matches('#matches', /No match/)
  await set('query', 'oHer')
  await matches('#matches', /GLO1127666MRE2@EME/)
  await el('[data-use="hero"]').click()
  await matches('.baseline', /ZEROHERO/)
  // With 32 kWh storage and a 2 kWh reserve, 28.5 kWh deliverable minus
  // 12 kWh home use leaves 16.5 kWh in summer. Balanced sells half.
  await matches('.baseline', /\$0\.36/) // 203.5 - 85 - 82.5 cents
  await matches('#verdict', /\$281 with SolarMax/)
  await matches('#cross-note', /SolarMax costs \$1\.37 less/)
  assert.equal(await el('.track').count(), 8)
  await el('[data-plan="ovo"]').click()
  await matches('#detail-ovo', /1¢ retailer/)
  await matches('#detail-ovo', /no forced sales/)
  await el('[data-plan="max"]').click()
  await matches('#detail-max', /8\.25 kWh sold/)
  await matches('#detail-max', /3\.06 kWh of free charging/)
  await matches('#detail-max', /2\.77 kWh available/)
  await strategy('active')
  await matches('#detail-max', /16\.5 kWh sold/)
  await matches('#verdict', /\$294 with SolarMax/)
  await matches('.baseline', /−\$0\.34/) // 15 × 10¢ plus 1.5 × 2¢
  await strategy('simple')
  await matches('#verdict', /\$277 with SolarMax/)
  await matches('#detail-max', /no forced sales/)
  assert.doesNotMatch(await read('#detail-max'), /paid top-ups/)
  assert.ok(await el('#graph').isHidden())
  await set('solar', 4)
  await matches('#verdict', /\$13 with Free 4/)
  await strategy('balanced')
  await matches('#verdict', /ZEROHERO leads/)
  await matches('#season-note', /Set and forget favours Free 4/)
  await matches('#bars', /\$0\.95/)
  await set('solar', 5)
  await matches('#cross-note', /SolarMax leads below 1\.6 kWh.*ZEROHERO leads above/)
  await set('summer', 0)
  await matches('#cross-note', /SolarMax costs \$0\.01 less/)
  await el('#graph').press('ArrowRight')
  assert.equal(await el('#summer').inputValue(), '1')
  const bounds = await el('#curve').boundingBox()
  await page.mouse.click(bounds.x + bounds.width * 0.8, bounds.y + bounds.height * 0.5)
  assert.ok(Number(await el('#summer').inputValue()) > 70)
  await matches('#cross-note', /ZEROHERO costs/)
  await pick('curve-season', 'winter')
  await matches('#cross-note', /No spare solar/)
  await set('solar', '')
  await pick('curve-season', 'summer')
  await el('#sales').uncheck()
  assert.equal(await el('#curve').count(), 0)
  await matches('#cross-note', /Enable/)
  await el('#grid').uncheck()
  await el('#rewards').uncheck()
  await strategy('active')
  await matches('#detail-max', /no forced sales/)
  assert.doesNotMatch(await read('#detail-max'), /free charging|paid top-ups/)
  for (const key of ['sales', 'grid', 'rewards']) {
    assert.ok(!(await el('#' + key).isChecked()))
    await el('#' + key).check()
  }
  await strategy('balanced')
  await el('#reward').uncheck()
  await matches('.baseline', /\$1\.21/)
  await el('#rewards').uncheck()
  await matches('.baseline', /\$1\.87/)
  await el('#reward').check()
  await matches('.baseline', /\$1\.02/)
  await el('#rewards').check()
  await set('reserve', 32)
  await matches('#cross-note', /No spare solar/)
  assert.ok(await el('#graph').isHidden())
  await strategy('active')
  assert.equal(await el('#reserve').inputValue(), '32')
  await strategy('balanced')
  await click('defaults')
  await filter('free')
  await filter('vpp')
  assert.equal(await el('.plan').count(), 3) // Current plan stays pinned
  await matches('#verdict', /\$281 with SolarMax/)
  await choose('Future X', 'flat')
  await matches('#review', /membership needs checking/)
  await el('#show').click()
  await matches('#rows', /Check VPP/)
  assert.equal(await el('.bar-row').count(), 3)
  await el('#clear').click()
  await click('edit')
  await click('remove')
  await noReference()
  await matches('#annual', /Cost/)
  await filter('saved')
  await matches('#rows', /Star a plan/)
  await el('#clear').click()
  await el('[data-star="ovo"]').click()
  await filter('saved')
  assert.equal(await el('.plan').count(), 1)
  await el('#clear').click()

  await click('edit')
  await pick('retailer', 'OVO')
  await click('mode')
  for (const id of ['OVO704475MRE26', 'OVO704475MRE26@VEC', 'COV1117616MRE3@EME']) {
    await set('plan-id', id)
    await matches('#matches', /No match/)
  }
  await set('plan-id', 'OVO704475MRE26@EME')
  await el('[data-use="ovo"]').click()
  await matches('.baseline', /Free 4/)
  await matches('.baseline', /\$2\.44/)
  await click('edit')
  await click('manual')
  assert.ok(await el('#custom [name=supply]').inputValue())
  assert.equal(await el('#custom [name=day]').inputValue(), '')
  await click('cancel')
  await matches('.baseline', /Free 4/)
  await click('edit')
  await pick('retailer', 'CovaU')
  await click('mode')
  await set('plan-id', 'not-in-sample')
  await click('manual')
  assert.equal(await el('#custom [name=supply]').inputValue(), '')
  for (const [key, value] of Object.entries({
    title: 'Local <b>rate</b>',
    supply: '100',
    day: '30',
    fit: '5',
  }))
    await el('#custom [name="' + key + '"]').fill(value)
  await click('compare')
  assert.equal(await el('.baseline .name').textContent(), 'Local <b>rate</b>')
  // Equal day and evening rates favour selling spare PV directly.
  await matches('.baseline', /−\$0\.95/)
  await el('#edit').click()
  await el('#custom [name="sale"]').fill('15')
  await click('compare')
  await matches('.baseline', /−\$1\.73/)
  await matches('#cross-note', /throughout the tested range/)
  await click('edit')
  await el('#custom [name=fit]').fill('')
  await click('compare')
  await matches('#review', /missing export rate/)
  await matches('.baseline', /—/)
  await set('cloudy', 0)
  await matches('.baseline', /\$10\.24/) // No winter exports. 30.8 kWh × 30¢ + $1.
  await set('cloudy', 100)
  assert.doesNotMatch(await read('#rows'), /Save \$/)
  await click('edit')
  await el('#custom [name=fit]').fill('0')
  await click('compare')
  await matches('#annual', /vs current/)
  await reset()
  await blank()

  await page.setViewportSize({ width: 390, height: 820 })
  await set('postcode', '5000')
  await answer('storage', true)
  assert.ok(await el('#entry-battery').isVisible())
  assert.ok(await el('#entry-solar').isHidden())
  await answer('panels', true)
  await set('entry-solar', '6.6')
  await set('entry-battery', 0)
  await submit()
  await matches('#entry-error', /positive battery capacity/)
  await set('entry-battery', '9.5')
  await click('example')
  await matches('#summary', /Example .*10 kW solar .* 32 kWh battery/)
  await click('change')
  assert.equal(await el('#entry-solar').inputValue(), '6.6')
  await submit()
  await matches('#summary', /^6\.6 kW solar \+ 9\.5 kWh battery$/)
  await matches('#basis', /0 \/ 0 kWh offered/)
  await openAssumptions(true)
  assert.equal(await el('#solar').inputValue(), '6.6')
  assert.equal(await el('#battery').inputValue(), '9.5')
  await set('battery', 24)
  await set('summer', 40)
  await summary.click()
  await el('#ranges').waitFor({ state: 'hidden' })
  await matches('#basis', /3\.56 \/ 0 kWh offered/)
  await openAssumptions(true)
  assert.equal(await el('#summer').inputValue(), '40')
  await click('back')
  await el('#ranges').waitFor({ state: 'hidden' })
  await matches('#basis', /3\.56 \/ 0 kWh offered/)
  await click('change')
  assert.equal(await el('#entry-battery').inputValue(), '24')
  await submit()
  await matches('#basis', /3\.56 \/ 0 kWh offered/)
  await click('change')
  await set('entry-solar', '')
  await submit()
  await matches('#summary', /10 kW solar \(example\) \+ 24 kWh battery/)
  await click('change')
  await set('entry-solar', -1)
  await answer('panels', false)
  assert.ok(await el('#entry-solar').isDisabled())
  await submit()
  await matches('#summary', /^24 kWh battery$/)
  await reset()
  await blank()
  await enter(false, true)
  await noReference()
  await openAssumptions()
  await matches('#limits', /No resale/)
  await matches('#verdict', /5\.2 kWh of free charging/)
  await matches('#rows', /\$3\.45/)
  assert.ok(await el('#sales').isHidden())
  assert.ok(await el('#cross').isHidden())
  assert.equal(await el('.track').count(), 3)
  await el('[data-plan="ovo"]').click()
  await matches('#detail-ovo', /Summer · 13\.3 kWh of free charging/)
  await matches('#detail-ovo', /Winter · 5\.2 kWh of free charging/)
  await click('change')
  await enter(true, false)
  await openAssumptions()
  assert.ok(await el('#strategy').isHidden())
  await matches('#verdict', /SolarMax .*\$6\.67/)
  assert.equal(await el('.track').count(), 6)
  for (const key of ['battery', 'grid', 'cross', 'reserve', 'sales'])
    assert.ok(await el('#' + key).isHidden())
  await set('generation', 0)
  await matches('#limits', /0 \/ .* kWh solar/)
  await set('generation', 100)
  await choose('GloBird', 'hero')
  await matches('#review', /requires solar and a battery/)
  await matches('.baseline', /—/)
  assert.doesNotMatch(await read('#rows'), /Save \$/)
  await reset()
  await enter(false, false)
  await noReference()
  assert.deepEqual(await freeLabels(), ['Free 50kWh', 'Free* 24kWh'])
  assert.ok(await el('#stars').isVisible())
  await matches('#basis', /16 kWh\/day/)
  // Flat comparator buys all 16 kWh plus supply.
  await matches('#rows', /\$8\.51/)
  assert.equal(await el('.track').count(), 3)
  await openAssumptions()
  assert.ok(await el('#sizes').isHidden())
  await click('edit')
  await click('manual')
  assert.ok(await el('#custom [name=fit]').isHidden())
  await el('#custom [name=supply]').fill('100')
  await el('#custom [name=day]').fill('30')
  await click('compare')
  await matches('.baseline', /\$5\.80/)
  await set('usage', 4)
  await matches('.baseline', /\$4\.60/)
  await reset()
  await enter(true, true)
  await noReference()
  await choose('GloBird', 'hero')
  await matches('#verdict', /\$281 with SolarMax/)
  for (const width of [1280, 1024, 791, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 820 })
    await click('change')
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await submit()
    await click('edit')
    assert.ok(await el('#editor').evaluate((d) => d.scrollWidth <= d.clientWidth))
    await click('cancel')
    await page.emulateMedia({ reducedMotion: width === 320 ? 'reduce' : 'no-preference' })
    await summary.press('Enter')
    await el('#ranges').waitFor({ state: 'visible' })
    const layout = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.tracks')].map((el) => el.getBoundingClientRect())
      const axis = document.querySelector('.axis').getBoundingClientRect()
      const ticks = [...document.querySelectorAll('.axis span')]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width)
      return [
        document.body.scrollWidth <= innerWidth,
        document.querySelector('#rows').getBoundingClientRect().bottom <=
          document.querySelector('#adjust').getBoundingClientRect().top,
        document.querySelector('#adjust').getBoundingClientRect().bottom <=
          document.querySelector('.charts').getBoundingClientRect().top,
        rows.every((r) => r.x === axis.x && r.width === axis.width),
        ticks.every((r, i) => !i || r.left >= ticks[i - 1].right),
        [...document.querySelectorAll('.band')].every(
          (el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1,
        ),
      ]
    })
    assert.ok(layout.every(Boolean), width + ' px ' + layout)
    await summary.press('Space')
    await el('#ranges').waitFor({ state: 'hidden' })
  }
  // No multi-network postcode in the pilot. Split its plans in this tab only.
  await reset()
  await page.evaluate(() => {
    const [area] = coverage
    const other = area.offers.slice(2)
    area.offers = area.offers.slice(0, 2)
    coverage.push({ ...area, network: 'Second test network', offers: other })
    coverage.push({ ...area, network: 'Empty test network', offers: [] })
  })
  await enter(true, true)
  await matches('#networks', /More than one/)
  assert.equal(await el('.plan').count(), 2)
  await choose('GloBird', 'hero')
  await pick('network', 'Second test network')
  await matches('#location', /Second test network/)
  await matches('#review', /another network/)
  assert.equal(await el('[data-plan="max"]').count(), 0)
  assert.doesNotMatch(await read('#rows'), /Save \$/)
  await click('edit')
  await click('remove')
  await pick('network', 'Empty test network')
  await matches('#rows', /No other matching offers/)
  assert.ok(await el('#verdict').isHidden())
  assert.deepEqual(errors, [])
  console.log(
    'Plan comparison passed strategies, entry, optional capacities, collapsible assumptions, coverage, four home types, lookup, rates, seasons, crossovers, filters and layouts.',
  )
} finally {
  await browser.close()
}
