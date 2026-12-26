// Offline plan comparison regression script. One Chromium page runs all journeys in order.
// See test/plan-comparison.md for acceptance criteria and state carried between scenarios.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { launchTestBrowser } from './chromium.mjs'

const browser = await launchTestBrowser()
let page
let current = 'Load the offline comparison'
const errors = []
function scenario(name) {
  // Attribute page errors and blocked requests before leaving the scenario.
  assert.deepEqual(errors, [])
  current = name
}

try {
  page = await browser.newPage()
  page.setDefaultTimeout(3500)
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
  const tariffFilter = (key, value) => el(`[name="${key}"][value="${value}"]`).check()
  const rates = (value) => tariffFilter('usageRates', value)
  const load = (value) => tariffFilter('load', value)
  const versions = el('[data-versions="free4"]')
  const keep = (id) => el(`[data-choose="${id}"]`).click()
  // Reset clears the household study only. Viewport, motion and catalogue survive.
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
  scenario('First visit and coverage')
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
  scenario('Default shortlist and energy limits')
  await noReference()
  await matches('#summary', /10 kW solar .* 32 kWh battery/)
  await matches('#verdict', /SolarMax .*−\$1\.01\/day/)
  await matches('#verdict', /3\.06 kWh of free charging/)
  const freeLabels = async () =>
    el('.band.free').evaluateAll((bands) =>
      bands.map((band) => band.innerText.replace(/\s+/g, ' ')),
    )
  assert.deepEqual(await freeLabels(), [
    'Free 50kWh',
    'Free 24kWh',
    'Free* 32kWh',
    'Free 30kWh',
    'Free* 50kWh',
    'Free* 24kWh',
  ])
  for (const [id, terms] of [
    ['hero', /50 kWh .*28-day rule/],
    ['max', /50 kWh .*First daily tier/],
    ['ovo', /24 kWh .*fair-use threshold/],
  ]) {
    const band = el(`.plan:has([data-plan="${id}"]) .band.free`)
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
  // Subtraction alone would accept a missing amount (null) as zero.
  const near = (actual, expected) =>
    assert.ok(
      Number.isFinite(actual) && Number.isFinite(expected) && Math.abs(actual - expected) < 1e-8,
      `Expected ${expected} ± 1e-8, got ${actual}`,
    )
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
  assert.equal(await el('.plan').count(), 9)
  assert.ok(await el('[name=usageRates][value=tou]').isChecked())
  assert.ok(await el('[name=load][value=unsure]').isChecked())
  scenario('Sizes, lookup and strategy savings')
  // Include the single-rate comparator and hold 704475 for the original pair below.
  await rates('any')
  await versions.click()
  await keep('ovo')
  await versions.click()
  assert.equal(await el('.plan').count(), 11)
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
  assert.equal(await el('.track').count(), 22)
  await el('[data-plan="ovo"]').click()
  await matches('#detail-ovo', /1¢ retailer/)
  await matches('#detail-ovo', /no forced sales/)
  await el('[data-plan="max"]').click()
  await matches('#detail-max', /8\.25 kWh sold/)
  await matches('#detail-max', /3\.06 kWh of free charging/)
  await matches('#detail-max', /2\.77 kWh available/)
  await strategy('active')
  await matches('#detail-max', /16\.5 kWh sold/)
  await matches('#verdict', /\$296 with Battery Rewards/)
  await matches('.plan:has([data-plan=max]) .grid', /Save \$294/)
  await matches('.baseline', /−\$0\.34/) // 15 × 10¢ plus 1.5 × 2¢
  await strategy('simple')
  await matches('#verdict', /\$277 with SolarMax/)
  await matches('#detail-max', /no forced sales/)
  assert.doesNotMatch(await read('#detail-max'), /paid top-ups/)
  assert.ok(await el('#graph').isHidden())
  scenario('Annual reversal and summer crossover')
  // ZEROHERO is current, Free 4 is fixed and Set and forget is active.
  const annualPair = () =>
    page.evaluate(() => {
      const s = settings()
      return ['hero', 'ovo'].map((id) => Math.round(estimate(byId(id), s).year / 100))
    })
  await set('solar', 4)
  assert.deepEqual(await annualPair(), [762, 749])
  await matches('#verdict', /\$58 with FOUR4FREE/)
  // On the original pair, the strategy still changes the annual choice.
  await el('[data-star=ovo]').click()
  await filter('saved')
  await matches('#verdict', /\$13 with Free 4/)
  await strategy('balanced')
  await matches('#verdict', /ZEROHERO leads/)
  assert.deepEqual(await annualPair(), [719, 748])
  await matches('#season-note', /Set and forget favours Free 4/)
  await matches('#bars', /\$0\.95/)
  await filter('saved')
  await el('[data-star=ovo]').click()
  await matches('#verdict', /\$58 with FOUR4FREE/)
  await pick('second', 'max')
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
  scenario('Operating choices and reserve')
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
  scenario('Filters and shortlist')
  await filter('free')
  await filter('vpp')
  assert.equal(await el('.plan').count(), 6) // Current plan stays pinned
  await matches('#verdict', /\$281 with SolarMax/)
  await choose('Future X', 'flat')
  await matches('#review', /consent checkbox/)
  await matches('#bars', /ZEROHERO/)
  assert.equal(await el('.bar-row').count(), 6)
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

  scenario('Exact lookup and manual rates')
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

  scenario('Optional sizes and assumption edits')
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
  scenario('Equipment changes and incompatible references')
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
  assert.equal(await el('.track').count(), 6)
  await rates('any')
  await el('[data-plan="ovo"]').click()
  await matches('#detail-ovo', /Summer · 4 kWh for the house .*13\.3 kWh of free charging/)
  await matches('#detail-ovo', /Winter · 18\.8 kWh for the house .*5\.2 kWh of free charging/)
  await click('change')
  await enter(true, false)
  await openAssumptions()
  assert.ok(await el('#strategy').isHidden())
  await matches('#verdict', /SolarMax .*\$6\.67/)
  assert.equal(await el('.track').count(), 14)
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
  assert.deepEqual(await freeLabels(), ['Free 50kWh', 'Free 24kWh', 'Free 30kWh', 'Free* 24kWh'])
  assert.ok(await el('#stars').isVisible())
  await matches('#basis', /16 kWh\/day/)
  await rates('any')
  // Flat comparator buys all 16 kWh plus supply.
  await matches('#rows', /\$8\.51/)
  assert.equal(await el('.track').count(), 5)
  await click('all-matches')
  assert.equal(await el('.track').count(), 6)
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
  scenario('Free 4 grid charging choice')
  // P8a.3a. Start without a profile or explicit capacity. Verify both general
  // schedules independently against the four published supplies before GST.
  await reset()
  await enter(false, true)
  await matches('#summary', /Example .*32 kWh battery/)
  await matches('#circuit', /assume no controlled load/)
  await matches('.version-bar:has([data-versions=free4])', /Suggested · Cheaper top-ups/)
  assert.match(await versions.getAttribute('aria-label'), /4 of 4 match your filters/)
  await openAssumptions()
  await el('#grid').uncheck()
  await matches('.version-bar:has([data-versions=free4])', /Suggested · One paid rate/)
  await el('#grid').check()
  await matches('.version-bar:has([data-versions=free4])', /Suggested · Cheaper top-ups/)
  await click('back')
  const options = [
    ['ovo-one', 'OVO704473MRE26@EME', 188.23, false],
    ['ovo', 'OVO704475MRE26@EME', 188.23, true],
    ['ovo-one-cl', 'OVO704474MRE26@EME', 188.2, false],
    ['ovo-cl', 'OVO704476MRE26@EME', 188.17, true],
  ]
  const remaining = 12 - 5.2 * 0.95 ** 2
  near(remaining, 7.307)
  for (const [id, planId, supply, shoulder] of options) {
    scenario(`Free 4 winter arithmetic · ${planId}`)
    const actual = await page.evaluate((id) => {
      const p = byId(id)
      const s = settings()
      return {
        id: p.planId,
        simple: guide.cost(p, { ...s, strategy: 'simple' }, 'winter'),
        balanced: guide.cost(p, s, 'winter'),
      }
    }, id)
    assert.equal(actual.id, planId)
    for (const d of [actual.simple, actual.balanced]) {
      near(d.freeHouse, 18.8)
      near(d.inWindow, 5.2)
      near(d.supply, supply * 1.1)
    }
    const direct = shoulder ? (remaining - 4) * 51.11 + 4 * 29.59 : remaining * 38.1
    const charge = shoulder ? remaining / 0.95 ** 2 : 0
    near(actual.simple.outside, 0)
    near(actual.simple.net, (supply + direct) * 1.1)
    near(actual.balanced.outside, charge)
    near(actual.balanced.shoulderInput, charge)
    near(actual.balanced.net, (supply + (shoulder ? charge * 15.49 : direct)) * 1.1)
  }
  scenario('Free 4 winter reversal')
  await el('[name=load][value=unsure]').press('ArrowRight')
  await matches('#rows', /General use only/)
  await matches('#circuit', /expired/)
  assert.ok(await el('#verdict').isHidden())
  assert.ok(await el('.charts').isHidden())
  await el('[name=load][value=yes]').press('ArrowRight')
  assert.ok(await el('[name=load][value=no]').isChecked())
  await matches('#rows', /Check network tariff/)
  await matches('.version-bar:has([data-versions=free4])', /8.1 kWh .*\$1.68 less per winter day/)
  assert.match(
    await versions.getAttribute('aria-label'),
    /Compare versions .*2 of 4 match your filters/,
  )
  await versions.press('Enter')
  assert.equal(await versions.getAttribute('aria-expanded'), 'true')
  assert.ok(await versions.evaluate((node) => node === document.activeElement))
  assert.equal(await el('.option').count(), 4)
  assert.equal(await el('.option.outside').count(), 2)
  assert.equal(await el('.option.outside button').count(), 0)
  for (const [id] of options.slice(2)) await matches(`[data-version="${id}"]`, /Outside filters/)
  await matches('[data-version=ovo-one]', /\$5.13/)
  await matches('[data-version=ovo]', /\$3.45/)
  await matches('#bars', /\$3.45/)
  await strategy('simple')
  await matches('.version-bar:has([data-versions=free4])', /Suggested · One paid rate\s+.*10¢ less/)
  await matches('[data-version=ovo]', /\$5.23/)
  await matches('#bars', /\$5.13/)
  assert.match(
    await el('.plan:has([data-plan=ovo-one]) .track').getAttribute('aria-label'),
    /41.91¢/,
  )
  scenario('Free 4 choice and stars')
  // Versions still open, no controlled load, Set and forget.
  await el('[data-choose=ovo-one]').press('Space')
  await strategy('active')
  await matches('.version-bar:has([data-versions=free4])', /Your choice · One paid rate/)
  await el('[data-star=ovo-one]').click()
  await el('[data-star=ovo-one]').click()
  await matches('.version-bar:has([data-versions=free4])', /Your choice · One paid rate/)
  await matches('#bars', /\$5.13/)
  await load('yes')
  await matches('.version-bar:has([data-versions=free4])', /outside your filters/)
  assert.equal(await el('[data-plan=ovo-cl]').count(), 1)
  await load('no')
  await matches('.version-bar:has([data-versions=free4])', /Your choice · One paid rate/)
  await el('[data-auto]').press('Enter')
  await matches('.version-bar:has([data-versions=free4])', /Suggested · Cheaper top-ups/)
  await el('[data-star=ovo]').click()
  await strategy('simple')
  assert.equal(await el('[data-star=ovo]').getAttribute('aria-pressed'), 'true')
  await filter('saved')
  assert.match(await versions.getAttribute('aria-label'), /1 of 4 matches/)
  await matches('#rows .grid', /\$5.23/)
  await filter('saved')
  await rates('single')
  await matches('.version-bar:has([data-versions=free4])', /Outside your filters/)
  assert.equal(await el('.bar-row').count(), 1)
  await matches('#bars', /Anytime/)
  await click('all-matches')
  assert.equal(await el('.bar-row').count(), 2)
  await click('suggestions')
  await rates('tou')
  await el('[data-star=ovo]').click()
  await matches('.version-bar:has([data-versions=free4])', /Suggested · One paid rate/)
  await strategy('balanced')
  // Search ignores discovery filters. Each reference retains its own dates,
  // usage rates and circuit when the automatic suggestion changes.
  for (const [id, planId] of options) {
    scenario(`Free 4 current plan · ${planId}`)
    await click('edit')
    await pick('retailer', 'OVO')
    assert.equal(await el('#matches button').count(), 4)
    await click('mode')
    await set('plan-id', planId)
    assert.equal(await el('#matches button').count(), 1)
    await el(`[data-use="${id}"]`).click()
    assert.ok(await el(`.baseline [data-plan="${id}"]`).isVisible())
    if (id.endsWith('-cl')) {
      await matches('.baseline', /General use only/)
      assert.doesNotMatch(await read('#rows'), /Save \$/)
    }
  }
  scenario('Free 4 pinned comparator')
  await choose('OVO', 'ovo-one')
  await matches('.baseline .grid', /\$5.13/)
  await matches('.plan:has([data-plan=ovo]) .grid', /Save \$308/)
  await matches('#bars', /Free 4 \(current\)/)
  await strategy('simple')
  assert.equal(await el('.baseline [data-plan=ovo-one]').count(), 1)
  await matches('[data-version=ovo]', /\$5.23/)
  await rates('single')
  await matches('.baseline', /Outside filters/)
  await matches('#bars', /Anytime/)
  scenario('Free 4 missing exports and circuit holds')
  await reset()
  await enter(true, true)
  await versions.click()
  await keep('ovo-one')
  await matches('.plan:has([data-plan=ovo-one]) .grid', /Export unknown/)
  await matches('[data-version=ovo]', /1¢ export/)
  await openAssumptions()
  await set('solar', 4)
  await matches('.plan:has([data-plan=ovo-one]) .grid', /—[\s\S]*\$2\.09/)
  await set('solar', '')
  await click('back')
  assert.equal(await el('.bar-row').count(), 6)
  assert.equal(await el('#first option[value=ovo-one]').count(), 0)
  await el('[data-plan=ovo-one]').click()
  await matches('#detail-ovo-one', /Annual cost unavailable/)
  assert.doesNotMatch(await read('#detail-ovo-one'), /1¢ retailer/)
  await keep('ovo')
  assert.equal(await el('#first option[value=ovo]').count(), 1)
  await pick('first', 'ovo')
  await matches('#cross-note', /Free 4/)
  await load('yes')
  assert.ok(await el('#verdict').isHidden())
  await matches('.version-bar:has([data-versions=free4])', /For review/)
  await rates('single')
  await matches('.empty', /Try Any/)
  scenario('AGL quote and charging hours')
  // AGL is a GST-inclusive 5000 quote. Origin has three archived revisions.
  await reset()
  await enter(true, true)
  const agl = '.plan:has([data-plan=agl])'
  const origin = '.plan:has([data-plan=origin])'
  await matches(agl, /5000 quote/)
  await matches(agl, /−\$0\.70[\s\S]*\$3\.00[\s\S]*\$423/)
  await el('[data-plan=agl]').click()
  await matches('#detail-agl', /VPP enrolment is separate/)
  await matches('#detail-agl', /10 kVA per phase/)
  assert.equal(await el('#first option[value=agl]').count(), 1)
  await matches('#bars', /Battery Rewards/)
  const quote = await page.evaluate(() => {
    const p = byId('agl')
    const s = settings()
    const dark = guide.season({ ...s, solar: 0 }, 'winter').samples[0]
    return {
      buy: p.buy,
      sell: p.sell,
      simple: guide.day(p, { ...s, strategy: 'simple' }, dark, 0),
      balanced: guide.day(p, s, dark, 0),
      october: guide.day(p, s, s.days.summer.samples[0], 0.5),
    }
  })
  assert.deepEqual(quote.buy, [
    [0, 48.004],
    [1, 31.207],
    [6, 48.004],
    [10, 22.055],
    [15, 48.004],
  ])
  assert.deepEqual(quote.sell, [
    [0, 1],
    [17, 26],
    [21, 1],
  ])
  // 8 kWh evening plus midnight–1 am at peak. No second GST uplift.
  near(quote.simple.net, 174.603 + 9 * 48.004 + 3 * 31.207 + 18.8 * 22.055)
  near(quote.october.evening, 8.25 * 26)
  near(quote.october.daytime, quote.october.daytimeKWh)
  // 10–11 am has 6 kWh of headroom, then 1.3 kWh per hour under heating.
  near(quote.balanced.shoulderInput, 11.2)
  near(quote.balanced.net, 174.603 + 30 * 22.055 + (12 - 11.2 * 0.95 ** 2) * 31.207)
  scenario('Origin versions and peak hours')
  await matches(origin, /−\$0\.99[\s\S]*\$3\.45[\s\S]*\$452/)
  const originBands = el(origin + ' .track')
  assert.match(await originBands.first().getAttribute('aria-label'), /17:00–21:00 · 58\.96¢/)
  assert.match(await originBands.last().getAttribute('aria-label'), /17:00–21:00 · 27¢/)
  // A single match should occupy just the standard row. Opening the
  // plan still exposes the other revisions without relaxing a filter.
  const originToggle = el('[data-versions=earner]')
  const originName = el('[data-plan=origin]')
  await load('no')
  for (const width of [1434, 390]) {
    await page.setViewportSize({ width, height: 850 })
    assert.ok(await originToggle.isHidden())
    assert.equal(
      (await el(origin).boundingBox()).height,
      (await el(origin + ' .grid').boundingBox()).height + 1,
    )
    assert.ok(await versions.isVisible())
    await originName.press('Enter')
    await matches(origin, /8\.25 kWh/)
    assert.match(await originToggle.getAttribute('aria-label'), /1 of 3 matches/)
    await originToggle.press('Space')
    assert.equal(await el('#versions-earner .option.outside').count(), 2)
    await originName.press('Enter')
    assert.ok(await originToggle.isHidden())
  }
  await load('unsure')
  assert.ok(await originToggle.isVisible())
  await originToggle.click()
  await keep('origin-cl')
  await originToggle.click()
  await load('no')
  await matches(origin, /outside your filters/)
  await originToggle.click()
  await el('[data-auto=earner]').click()
  await originToggle.press('Enter')
  assert.ok(await originToggle.isHidden())
  assert.ok(await originName.evaluate((node) => node === document.activeElement))
  await load('unsure')
  const earner = await page.evaluate(() => {
    const s = settings()
    const p = byId('origin')
    const october = guide.day(p, s, s.days.summer.samples[0], 0.5)
    const dark = guide.season({ ...s, solar: 0 }, 'winter').samples[0]
    const run = (strategy) => guide.day(p, { ...s, strategy }, dark, 0)
    return { october, simple: run('simple'), balanced: run('balanced') }
  })
  near(earner.october.evening, 8.25 * 27)
  near(earner.october.daytime, earner.october.daytimeKWh * 2)
  // Only 5–8 pm is peak in the uniform 8 kWh evening example.
  near(earner.simple.peak, 6 * 58.96)
  near(earner.simple.ordinary, (18.8 + 2 + 4) * 33)
  near(earner.balanced.outside, 6 / 0.95 ** 2)
  near(earner.balanced.net, 184.03 + (18.8 + 2 + 4 + 6 / 0.95 ** 2) * 33)
  await strategy('active')
  await matches('#verdict', /Battery Earner .*−\$3\.03/)
  scenario('Evening filters and pinned revisions')
  await filter('evening')
  await filter('vpp')
  assert.ok(await el(agl).isVisible())
  assert.ok(await el(origin).isVisible())
  await filter('free')
  assert.equal(await el(agl).count(), 0)
  assert.equal(await el(origin).count(), 0)
  await click('clear')
  await el('[data-star=agl]').click()
  await filter('saved')
  await matches('#rows', /Battery Rewards/)
  assert.equal(await el('.bar-row').count(), 1)
  await click('clear')
  await click('edit')
  await pick('retailer', 'AGL')
  await set('query', 'Energy Rewards')
  await el('[data-use=agl]').click()
  await matches('.baseline', /Battery Rewards/)
  await matches('#annual', /vs current/)
  assert.equal(await el('#first').inputValue(), 'agl')
  await click('edit')
  await click('manual')
  assert.equal(await el('#custom [name=supply]').inputValue(), '174.603')
  assert.equal(await el('#custom [name=day]').inputValue(), '')
  await click('cancel')
  await choose('Origin', 'origin')
  await matches('.baseline', /Battery Earner/)
  await pick('second', 'max')
  await matches('#cross-note', /Battery Earner/)
  await load('yes')
  await el('[data-versions=earner]').click()
  await matches('#versions-earner', /22\.19¢/)
  await matches('#versions-earner', /13\.95¢/)
  await keep('origin-tou')
  await strategy('simple')
  await matches('.plan:has([data-plan=origin-tou]) .grid', /General use only/)
  await matches('.baseline', /Outside filters/)
  assert.doesNotMatch(await read('#rows'), /Save \$/)
  await click('edit')
  await pick('retailer', 'Origin')
  assert.equal(await el('#matches button').count(), 3)
  await click('mode')
  await set('plan-id', 'ORI1206310MRE1@EME')
  await el('[data-use=origin-cl]').click()
  await matches('.baseline', /Flat circuit rate/)
  await matches('#review', /circuit usage/)
  scenario('Adelaide selection and exact IDs')
  // Expanded 5000 selection. Published features, conditional estimates
  // and confirmed access are three different questions.
  await reset()
  await enter(true, true)
  await matches('#location', /5000 .*SA Power Networks/)
  await matches('#archive', /Indicative .*Eligibility unconfirmed/)
  await matches('#sample', /8 retailers .*19 archived versions .*24–26 Dec 2026.*AGL quote/)
  await matches(
    '#scope',
    /9 total .*6 with free hours .*7 with timed exports .*7 with annual estimates/,
  )
  const plan = (id) => '.plan:has([data-plan="' + id + '"])'
  const track = (id, side) =>
    el(plan(id) + ' .track')
      .nth(side === 'buy' ? 0 : 1)
      .getAttribute('aria-label')
  const toggle = (family) => el('[data-versions="' + family + '"]').click()
  const additions = [
    ['GloBird', 'hero-cl', 'GLO1127667MRE2@EME'],
    ['GloBird', 'four', 'GLO1221670MRE1@EME'],
    ['GloBird', 'four-cl', 'GLO1221671MRE1@EME'],
    ['Dodo', 'dodo', 'DOD1110329SRE1@EME'],
    ['Dodo', 'dodo-cl', 'DOD1212809SRE1@EME'],
    ['Flow Power', 'flow-free', 'FP11199378MRE1@EME'],
    ['Flow Power', 'happy', 'FP11199048MRE2@EME'],
    ['Flow Power', 'happy-flat', 'FP11199047MRE2@EME'],
    ['AGL', 'standing', 'AGL15385SRE34@EME'],
  ]
  await click('edit')
  for (const [brand, id, planId] of additions) {
    scenario(`Adelaide selection and exact IDs · ${planId}`)
    await pick('retailer', brand)
    await click('mode')
    await set('plan-id', planId)
    assert.equal(await el('#matches button').count(), 1)
    assert.ok(await el('[data-use="' + id + '"]').isVisible())
  }
  await click('cancel')
  scenario('Dodo limits and standing offer')
  // Capture the same default examples for Dodo, FOUR4FREE and Flow before editing.
  const extra = await page.evaluate(() => {
    const s = settings()
    const dark = guide.season({ ...s, solar: 0 }, 'winter').samples[0]
    const sunny = s.days.summer.samples[0]
    const run = (id, f, opts = {}) => guide.day(byId(id), { ...s, ...opts }, f, 1)
    return {
      dark: run('dodo', dark),
      unknown: run('dodo-cl', dark, { grid: false }),
      sunny: run('dodo-cl', sunny),
      four: ['four', 'four-cl'].map((id) => run(id, sunny)),
      flow: ['flow-free', 'happy', 'happy-flat'].map((id) => run(id, sunny)),
      free: run('flow-free', dark),
      off: run('flow-free', dark, { free: false }),
      standing: run('standing', dark),
    }
  })
  // Noon to 3 pm only. Heating at 11 am is paid, leaving 1.3 kW of
  // charging headroom for that hour and 6 kW each at 10 am and 3 pm.
  near(extra.dark.freeHouse, 14.1)
  near(extra.dark.inWindow, 3.9)
  near(extra.dark.shoulderInput, 12 / 0.95 ** 2 - 3.9)
  near(extra.dark.net, (163.6829 + (4.7 + extra.dark.shoulderInput) * 17.8756) * 1.1)
  assert.equal(extra.unknown.net, null)
  assert.equal(extra.unknown.inWindow, null)
  near(extra.sunny.net, 163.6829 * 1.1 - extra.sunny.daytimeKWh)
  near(extra.standing.net, (163.6828 + 30.8 * 38.1002) * 1.1)
  await toggle('sharer')
  await matches('[data-version=dodo-cl]', /DOD1212809SRE1@EME[\s\S]*Limit and excess price unknown/)
  await keep('dodo-cl')
  assert.match(await track('dodo-cl', 'buy'), /12:00–15:00 .*Allowance and excess rate unknown/)
  await matches(plan('dodo-cl') + ' .grid', /\$1\.41[\s\S]*—[\s\S]*Circuit excluded/)
  await el('[data-plan=dodo-cl]').click()
  assert.doesNotMatch(await read('#detail-dodo-cl'), /NaN|undefined|Infinity/)
  await load('no')
  await matches(plan('dodo'), /outside your filters/)
  await openAssumptions()
  await set('solar', 11)
  await matches(plan('dodo'), /Over 10 kW/)
  assert.equal(await el('#first option[value=dodo]').count(), 0)
  await set('solar', 10)
  assert.equal(await el('#first option[value=dodo]').count(), 1)
  await load('unsure')
  assert.ok(await el('[data-plan=dodo-cl]').isVisible())
  await el('[data-auto=sharer]').click()
  scenario('FOUR4FREE export versions')
  await toggle('four4free')
  for (const [i, id, first, tail] of [
    [0, 'four', 10, 6],
    [1, 'four-cl', 8, 5],
  ]) {
    near(extra.four[i].evening, 16.5 * first)
    await keep(id)
    assert.match(
      await track(id, 'sell'),
      new RegExp('16:00–23:00 .*' + first + '¢.*30 kWh, then ' + tail + '¢'),
    )
    await matches(plan(id), /3% discount assumed/)
    near(extra.four[i].discount, 198 * 0.03)
    near(extra.four[i].net, 198 * 0.97 - 16.5 * first)
    assert.equal(await el('#first option[value="' + id + '"]').count(), i === 0 ? 1 : 0)
  }
  await choose('GloBird', 'four')
  await matches('.baseline', /3% discount assumed/)
  await matches(plan('max'), /Save \$483/)
  await matches(plan('four-cl'), /General use only/)

  scenario('Payment discount reversal')
  // Discounts are household assumptions for all home types. The extra 1%
  // requires both answers. Export credits and ZEROHERO rewards stay separate.
  await reset()
  await enter(true, true)
  await load('no')
  await strategy('active')
  await choose('GloBird', 'hero')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const debit = el('#direct-debit')
  const onTime = el('#on-time')
  for (const width of [1434, 390]) {
    await page.setViewportSize({ width, height: 844 })
    await el('#archive a[href="#discounts"]').press('Enter')
    await page.waitForFunction(() => {
      const field = document.getElementById('discounts')
      const rect = field.getBoundingClientRect()
      return document.activeElement === field && rect.top > 0 && rect.bottom <= innerHeight
    })
    assert.ok(await debit.isChecked())
    assert.ok(await onTime.isChecked())
    assert.equal(await el('#discounts input').count(), 2)
    await click('back')
  }
  await page.setViewportSize({ width: 1280, height: 850 })
  await el('[data-plan=four]').click()
  await matches('#detail-four', /Payment discount[\s\S]*−\$0\.06[\s\S]*−\$0\.08/)
  await matches('#detail-four', /Annual example \$496/)
  await matches(plan('four') + ' .grid', /3% discount assumed[\s\S]*Pay \$180 more/)
  await matches('#bars', /FOUR4FREE/)
  await pick('second', 'four')
  const withDiscount = await read('#cross-note')
  await openAssumptions()
  const heroBefore = await read('.baseline')
  const testDiscount = async (rate) => {
    await matches('#discount-note', new RegExp('· ' + rate + '% off'))
    const [gross, discount, net, exported] = await page.evaluate(() => {
      const s = settings()
      const d = guide.cost(byId('four'), s, 'winter')
      return [d.supply + d.ordinary + d.paid + d.peak, d.discount, d.net, d.daytime + d.evening]
    })
    near(discount, (gross * rate) / 100)
    near(net, gross - discount - exported)
    assert.equal(await read('.baseline'), heroBefore)
  }
  await testDiscount(3)
  await debit.press('Space')
  await testDiscount(2)
  await matches(plan('four') + ' .grid', /Pay \$189 more/)
  await onTime.uncheck()
  await testDiscount(0)
  await debit.check()
  await testDiscount(0)
  await matches('#discount-note', /requires on-time payment/)
  await matches(plan('four') + ' .grid', /No discount[\s\S]*Pay \$206 more/)
  assert.notEqual(await read('#cross-note'), withDiscount)
  await strategy('balanced')
  await set('solar', 4.4)
  assert.ok(!(await onTime.isChecked()))
  await matches('#verdict', /ZEROHERO leads/)
  await onTime.check()
  await matches('#verdict', /\$9 with FOUR4FREE/)
  await debit.uncheck()
  await click('defaults')
  assert.ok(await debit.isChecked())
  await matches('#verdict', /\$9 with FOUR4FREE/)
  await reset()
  await enter(false, false)
  await openAssumptions()
  assert.ok(await debit.isVisible())
  await onTime.uncheck()
  await matches(plan('four') + ' .grid', /No discount/)
  scenario('One-off credit scope')
  // No documented sign-up credit in the sample. A synthetic one belongs
  // only to its exact revision and cannot affect either price comparison.
  const before = await read('#verdict')
  const costBefore = await read(plan('four') + ' .num:last-child')
  await page.evaluate(() => {
    byId('four').signupNote = '$200 after 90 days'
    render()
  })
  await matches(plan('four'), /One-off sign-up credit .*\$200 after 90 days .*Excluded/)
  assert.equal(await read(plan('four') + ' .num:last-child'), costBefore)
  assert.equal(await read('#verdict'), before)
  await load('yes')
  assert.doesNotMatch(await read(plan('four-cl')), /One-off sign-up/)
  await page.evaluate(() => delete byId('four').signupNote)
  await reset()
  await enter(true, false)
  assert.ok(await onTime.isChecked())
  await matches(plan('four'), /3% discount assumed/)
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  scenario('ZEROHERO without VPP membership')
  // Both standard ZEROHERO versions work without joining. The required
  // sign-up checkbox is separate from connection and event credits.
  await reset()
  await enter(true, true)
  await toggle('zerohero')
  await matches('#versions-zerohero', /membership is optional on both/)
  await matches('[data-version=hero]', /GLO1127666MRE2@EME[\s\S]*No separate circuit/)
  await matches('[data-version=hero-cl]', /GLO1127667MRE2@EME[\s\S]*28¢/)
  await filter('vpp')
  await matches('#review', /consent checkbox.*inverter details/)
  await matches(plan('hero') + ' .grid', /VPP optional[\s\S]*\$456/)
  await matches('#bars', /ZEROHERO/)
  await load('yes')
  await matches(plan('hero-cl'), /VPP optional/)
  await el('[data-plan=hero-cl]').click()
  await matches(
    '#detail-hero-cl',
    /consent checkbox.*inverter details.*\$1\/kWh VPP event credit is excluded/,
  )
  await load('unsure')
  await matches(plan('hero'), /VPP optional/)
  await choose('GloBird', 'hero-cl')
  await matches('.baseline', /VPP optional/)
  await strategy('active')
  await matches('.baseline', /General use only/)
  await matches('#annual', /Cost/)
  assert.equal(await el('#first option[value=hero-cl]').count(), 0)
  await filter('vpp')
  await openAssumptions()
  await el('#rewards').uncheck()
  await el('#reward').uncheck()
  await matches('.baseline .grid', /\$1\.71/)
  assert.doesNotMatch(await track('hero-cl', 'sell'), /10¢/)

  scenario('Flow export tiers and unpriced imports')
  // Compare export tiers without flattening the monthly import adjustment.
  await reset()
  await enter(true, true)
  near(extra.free.inWindow, 5.2)
  near(extra.off.inWindow, 0)
  for (const [i, first, tail] of [
    [0, 20, 5],
    [1, 35, 10],
    [2, 35, 10],
  ]) {
    assert.equal(extra.flow[i].net, null)
    near(extra.flow[i].evening, 15 * first + 1.5 * tail)
  }
  assert.match(await track('flow-free', 'buy'), /32 kWh .*8 kWh per hour/)
  assert.match(await track('flow-free', 'sell'), /17:30–21:30 .*20¢.*15 kWh, then 5¢/)
  await el('[data-plan=happy]').click()
  await matches(
    '#detail-happy',
    /Possible export credit[\s\S]*−\$2\.89[\s\S]*five-minute wholesale/,
  )
  await strategy('simple')
  assert.ok(await el('[data-plan=happy]').isHidden())
  await click('all-matches')
  assert.doesNotMatch(await read('#detail-happy'), /Possible export credit/)
  await click('suggestions')
  await strategy('balanced')
  await rates('single')
  assert.equal(await el('.plan').count(), 3)
  await matches(
    '#scope',
    /3 total .*0 with free hours .*1 with timed exports .*2 with annual estimates/,
  )
  assert.match(await track('happy-flat', 'sell'), /17:30–21:30 .*35¢.*15 kWh, then 10¢/)
  assert.doesNotMatch(await read('#bars'), /Happy Hour|4Free/)
  await filter('evening')
  assert.equal(await el('.plan').count(), 1)
  assert.ok(await el('.charts').isHidden())
  await el('[data-star=happy-flat]').click()
  await rates('tou')
  await matches(plan('happy'), /outside your filters/)
  await rates('any')
  await matches(plan('happy-flat'), /Your choice/)
  await click('edit')
  await pick('retailer', 'Flow Power')
  await click('mode')
  await set('plan-id', 'FP11199047MRE2@EME')
  await el('[data-use=happy-flat]').click()
  await click('clear')
  await matches('#review', /wholesale adjustment/)
  await matches('.baseline', /Single rate/)
  assert.doesNotMatch(await read('#rows'), /Save \$/)
  await click('edit')
  await click('manual')
  assert.equal(await el('#custom [name=day]').inputValue(), '')
  assert.equal(await el('#custom [name=fit]').inputValue(), '')
  await click('cancel')

  scenario('Sort without changing the comparison')
  // Sorting changes only the display. Keep the current revision first,
  // including when its amount is missing, and put unpriced alternatives last.
  await reset()
  await enter(true, true)
  const ids = () => el('#rows [data-plan]').evaluateAll((nodes) => nodes.map((b) => b.dataset.plan))
  const sort = (value) => pick('sort', value)
  const verdict = await read('#verdict')
  const cross = await read('#cross-note')
  await sort('name')
  assert.deepEqual(await ids(), [
    'flow-free',
    'origin',
    'agl',
    'four',
    'ovo',
    'happy',
    'dodo',
    'max',
    'hero',
  ])
  await sort('year')
  assert.deepEqual(await ids(), [
    'max',
    'agl',
    'origin',
    'hero',
    'four',
    'dodo',
    'ovo',
    'flow-free',
    'happy',
  ])
  await matches('#selection-note', /Missing estimates come last/)
  assert.equal(await read('#verdict'), verdict)
  assert.equal(await read('#cross-note'), cross)
  await strategy('active')
  assert.equal(await el('#sort').inputValue(), 'year')
  assert.deepEqual((await ids()).slice(0, 3), ['agl', 'max', 'origin'])
  await sort('summer')
  assert.deepEqual((await ids()).slice(0, 3), ['origin', 'agl', 'max'])
  assert.equal(await el('#bars strong').first().innerText(), 'Battery Earner')
  await sort('winter')
  assert.deepEqual((await ids()).slice(0, 3), ['max', 'hero', 'dodo'])
  await choose('GloBird', 'hero')
  assert.deepEqual((await ids()).slice(0, 3), ['hero', 'max', 'dodo'])
  assert.equal(await el('#bars strong').first().innerText(), 'ZEROHERO')
  await sort('year')
  assert.deepEqual((await ids()).slice(0, 3), ['hero', 'agl', 'max'])
  await choose('Flow Power', 'happy')
  assert.deepEqual((await ids()).slice(0, 3), ['happy', 'agl', 'max'])
  await el('[data-star=max]').click()
  await el('[data-star=agl]').click()
  await filter('saved')
  assert.ok(await el('#sort').isVisible())
  await sort('winter')
  assert.deepEqual(await ids(), ['happy', 'max', 'agl'])
  await click('clear')
  await load('yes')
  await sort('year')
  assert.deepEqual(await ids(), [
    'happy',
    'dodo-cl',
    'four-cl',
    'hero-cl',
    'origin-cl',
    'ovo-one-cl',
  ])

  scenario('Useful actions with both systems')
  // P8a.3c. A suggestion needs a distinct use for this household. Compare
  // the same filters and exact revisions in both views, including partial rows.
  const counts = async (suggested, total) => {
    assert.equal(await read('#suggestions'), 'Suggested · ' + suggested)
    assert.equal(await read('#all-matches'), 'All matches · ' + total)
  }
  await reset()
  await enter(true, true)
  await counts(9, 9)
  assert.equal(await el('.action').count(), 9)
  await matches(plan('hero') + ' .action', /possible \$1/)
  await matches(plan('max') + ' .action', /15¢ .*5¢/)
  const retailerOrder = [
    'agl',
    'max',
    'dodo',
    'flow-free',
    'happy',
    'four',
    'hero',
    'origin',
    'ovo',
  ]
  assert.equal(await el('#sort').inputValue(), 'retailer')
  assert.deepEqual(await ids(), retailerOrder)
  await strategy('active')
  assert.deepEqual(await ids(), retailerOrder)
  await matches(plan('happy') + ' .action', /35¢ .*15 kWh.*10¢/)
  await strategy('simple')
  await counts(8, 9)
  await matches('#selection-note', /Happy Hour needs evening sales/)
  assert.deepEqual(
    await ids(),
    retailerOrder.filter((id) => id !== 'happy'),
  )
  await click('all-matches')
  assert.deepEqual(await ids(), retailerOrder)
  await click('suggestions')
  await matches(plan('flow-free') + ' .action', /8 kWh free each hour/)
  await matches(plan('origin') + ' .action', /outside .*5–9 pm peak/)
  await matches(plan('agl') + ' .action', /10 am–3 pm/)
  await rates('single')
  await filter('evening')
  await counts(0, 1)
  await matches('#rows', /Choose All matches/)
  await el('#all-matches').press('Enter')
  assert.deepEqual(await ids(), ['happy-flat'])
  await matches(plan('happy-flat') + ' .action', /No stored solar sales/)
  await el('[data-star=happy-flat]').click()
  await el('#suggestions').press('Space')
  await counts(0, 1)
  await matches(plan('happy-flat') + ' .action', /Kept/)
  await rates('any')
  await click('clear')
  await counts(10, 11)
  await strategy('active')
  assert.equal(await el('[data-star=happy-flat]').getAttribute('aria-pressed'), 'true')
  await counts(11, 11)
  await openAssumptions()
  await set('exportLimit', 0)
  // With no exports, only one anytime routine and no evening-only sale.
  await counts(9, 11)
  await matches(plan('happy-flat') + ' .action', /Kept/)
  assert.ok(!(await ids()).includes('standing'))
  await set('exportLimit', 10)
  await el('#sales').uncheck()
  await counts(10, 11)
  await el('#reward').uncheck()
  assert.doesNotMatch(await read(plan('hero') + ' .action'), /\$1/)
  await el('#grid').uncheck()
  await set('heat', 0)
  await counts(9, 11)
  assert.ok(!(await ids()).includes('flow-free'))
  await click('all-matches')
  await matches(plan('flow-free') + ' .action', /No free use/)
  // Apply the cap to suggested plans only. In this temporary example all
  // matching rows have the same retailer, names and amounts stay unchanged.
  assert.deepEqual(
    await page.evaluate(() => {
      const s = settings()
      const rows = selection(s).rows.map((r) => ({ ...r, p: { ...r.p, brand: 'Test' } }))
      const { suggestions, candidates } = curatePlans(rows, home)
      return [suggestions.length, candidates.length]
    }),
    [2, 11],
  )

  scenario('Useful actions without solar')
  await reset()
  await enter(false, true)
  await counts(6, 6)
  await matches(plan('agl') + ' .action', /11\.2 kWh .*10 am and 3 pm/)
  await matches(plan('origin') + ' .action', /6\.65 kWh overnight/)
  await matches(plan('ovo') + ' .action', /5\.2 kWh free/)
  const batteryOnly = await ids()
  await strategy('active')
  assert.deepEqual(await ids(), batteryOnly)
  await strategy('simple')
  await counts(4, 6)
  assert.deepEqual(await ids(), ['max', 'dodo', 'four', 'ovo-one'])
  await click('all-matches')
  await matches(plan('agl'), /Check access without solar/)
  await matches(plan('origin'), /No paid top-ups/)
  await toggle('earner')
  await keep('origin-tou')
  await click('suggestions')
  await counts(4, 6)
  await matches(plan('origin-tou') + ' .action', /Kept/)
  await load('no')
  await matches(plan('origin'), /outside your filters/)
  await load('unsure')
  await matches(plan('origin-tou'), /Your choice/)
  await strategy('balanced')
  await openAssumptions()
  await el('#grid').uncheck()
  await counts(4, 6)
  await matches(plan('origin-tou') + ' .action', /Kept/)
  await choose('AGL', 'agl')
  await counts(4, 5)
  await matches('.baseline', /Battery Rewards/)
  await matches('#review', /eligibility without solar/)
  await rates('any')
  await counts(5, 7)
  await click('all-matches')
  await matches('.baseline', /Battery Rewards/)
  await matches('#bars', /Standing Offer/)
  await click('suggestions')
  assert.doesNotMatch(await read('#bars'), /Standing Offer/)
  assert.doesNotMatch(await read('#rows'), /Save \$/)

  // P8a.3d. Start each journey from the three answers alone. Check
  // viewport geometry separately from any claim about human completion time.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [390, 1434]) {
    scenario('Journey · solar and battery')
    const height = 844
    await page.setViewportSize({ width, height })
    await reset()
    await blank()
    await enter(true, true)
    await noReference()
    await counts(9, 9)
    await matches('#scope', /7 with annual estimates/)
    const firstAction = await el('.action').first().boundingBox()
    assert.ok(firstAction, `Missing first plan action at ${width}px`)
    const bottom = firstAction.y + firstAction.height
    assert.ok(
      firstAction.y > 0 && bottom <= height,
      `First plan action spans y=${firstAction.y}–${bottom} in a ${width}×${height} viewport`,
    )
    await el('[data-star=agl]').click()
    await el('[data-star=max]').click()
    await matches('[data-filter=saved]', /Shortlist 2/)
    await el('[data-plan=ovo]').scrollIntoViewIfNeeded()
    const button = await el('[data-filter=saved]').boundingBox()
    assert.ok(
      button && button.y >= 0 && button.y + button.height <= height,
      `Shortlist button bounds ${JSON.stringify(button)}`,
    )
    await filter('saved')
    assert.deepEqual(await ids(), ['agl', 'max'])
    const firstStar = await el('[data-star=agl]').boundingBox()
    assert.ok(
      firstStar && firstStar.y >= button.height && firstStar.y + firstStar.height <= height,
      `First star bounds ${JSON.stringify(firstStar)}, button height ${button.height}`,
    )
    await choose('GloBird', 'hero')
    assert.doesNotMatch(await read('.baseline'), /Not shortlisted|Outside filters/)
    assert.deepEqual(await ids(), ['hero', 'agl', 'max'])
    await strategy('active')
    await matches('#verdict', /\$296 with Battery Rewards/)
    await matches('#season-note', /Battery Rewards in summer and SolarMax in winter/)
    await matches('#season-note', /\$2 apart .*full year/)
    await matches('#season-note', /On Battery Rewards, selling spare solar .*same plan/)
    await pick('first', 'agl')
    await pick('second', 'max')
    await matches('#cross-note', /SolarMax leads below 10\.29 kWh.*Battery Rewards leads above/)
    await strategy('simple')
    await matches('#cross-note', /Set and forget/)
    await click('clear')
    await strategy('balanced')
    await openAssumptions()
    await set('solar', 4)
    await matches('#verdict', /\$58 with FOUR4FREE/)
    await set('solar', 5)
    await pick('first', 'hero')
    await matches('#cross-note', /SolarMax leads below 1\.6 kWh/)
    await set('solar', '')
    await matches('#cross-note', /SolarMax costs less throughout/)
    await el('#sales').uncheck()
    await matches('#cross-note', /Enable/)
    await el('#sales').check()
    await click('back')
    await strategy('active')
    await matches(plan('flow-free') + ' .hold', /Variable imports/)
    await matches(plan('flow-free') + ' .action', /Possible summer export credit \$3\.08/)
    await choose('Flow Power', 'happy')
    await matches('.baseline', /Variable imports/)
    await matches('#review', /wholesale adjustment/)
    assert.doesNotMatch(await read('#rows'), /Save \$/)
    await load('yes')
    await matches('#scope', /break-even needs two priced plans/)
    assert.ok(await el('.charts').isHidden())
    for (const [household, solar, battery, size, priced] of [
      ['battery only', false, true, 6, 4],
      ['solar only', true, false, 5, 5],
      ['neither', false, false, 4, 4],
    ]) {
      scenario(`Journey · ${household}`)
      await reset()
      await blank()
      await enter(solar, battery)
      await noReference()
      await counts(size, size)
      await matches('#scope', new RegExp(priced + ' with annual estimates'))
      assert.equal(await el('#strategy').isVisible(), battery)
      assert.ok(await el('#cross').isHidden())
      assert.equal(await el('.track').count(), size * (solar ? 2 : 1))
      if (battery) {
        await matches(plan('agl') + ' .hold', /Check access/)
        await matches(plan('ovo') + ' .grid', /\$3\.45/)
        await strategy('simple')
        await counts(4, 6)
        await matches(plan('ovo-one'), /\$5\.13/)
      }
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
      if (solar) {
        assert.ok(await el('[data-plan=ovo]').isVisible()) // Uncorrected 704475.
        await el('[data-plan=max]').click()
        await matches('#detail-max', /Summer .*52\.34 kWh exported directly/)
        await matches('#detail-max', /Winter .*9\.7 kWh exported directly/)
      } else if (!battery) {
        await el('[data-plan=ovo-one]').click()
        await matches('#detail-ovo-one', /Summer · 4 kWh for the house in free hours/)
        await matches('#detail-ovo-one', /Winter · 18\.8 kWh for the house in free hours/)
      }
    }
  }

  scenario('Expanded comparison layout')
  await reset()
  await enter(true, true)
  await choose('GloBird', 'hero')
  await versions.click()
  await el('[data-versions=earner]').click()
  for (const family of ['sharer', 'four4free', 'zerohero']) await toggle(family)
  await el('[data-plan=happy]').click()
  await toggle('happy')
  for (const width of [1280, 1024, 791, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 820 })
    await click('change')
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await submit()
    await click('edit')
    assert.ok(await el('#editor').evaluate((d) => d.scrollWidth <= d.clientWidth))
    await click('cancel')
    await page.emulateMedia({
      reducedMotion: width === 320 ? 'reduce' : 'no-preference',
    })
    await summary.press('Enter')
    await el('#ranges').waitFor({ state: 'visible' })
    const layout = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.tracks')].map((el) => el.getBoundingClientRect())
      const axis = document.querySelector('.axis').getBoundingClientRect()
      const ticks = [...document.querySelectorAll('.axis span')]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width)
      return {
        fitsViewport: document.body.scrollWidth <= innerWidth,
        options: document.querySelectorAll('.option').length,
        overflowing: [
          ...document.querySelectorAll(
            '.option, #tariffs, .version-bar, #browse, .action, #discounts',
          ),
        ]
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.id || el.className, el.scrollWidth, el.clientWidth]),
        rowsBeforeAdjustments:
          document.querySelector('#rows').getBoundingClientRect().bottom <=
          document.querySelector('#adjust').getBoundingClientRect().top,
        adjustmentsBeforeCharts:
          document.querySelector('#adjust').getBoundingClientRect().bottom <=
          document.querySelector('.charts').getBoundingClientRect().top,
        aligned: rows.every((r) => r.x === axis.x && r.width === axis.width),
        ticksClear: ticks.every((r, i) => !i || r.left >= ticks[i - 1].right),
      }
    })
    assert.deepEqual(layout, {
      fitsViewport: true,
      options: 15,
      overflowing: [],
      rowsBeforeAdjustments: true,
      adjustmentsBeforeCharts: true,
      aligned: true,
      ticksClear: true,
    })
    const clipped = await el('.band').evaluateAll((bands) =>
      bands
        .filter(
          (el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1,
        )
        .map((el) => [
          el.textContent,
          el.scrollWidth,
          el.clientWidth,
          el.scrollHeight,
          el.clientHeight,
        ]),
    )
    assert.deepEqual(clipped, [], `Clipped tariff labels at ${width}px`)
    await summary.press('Space')
    await el('#ranges').waitFor({ state: 'hidden' })
  }
  scenario('Split and empty networks')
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
    'Plan comparison passed phone and desktop shortlists, seasonal choices, missing price explanations, stable sorting, payment discounts, one-off notes, household curation, Adelaide coverage, missing allowances, variable imports, VPP scope, AGL and Origin, version selection, winter reversal, strategies, entry, optional capacities, collapsible assumptions, coverage, four home types, lookup, rates, seasons, crossovers, filters and layouts.',
  )
} catch (error) {
  const viewport = page?.viewportSize()
  const size = viewport ? `${viewport.width}×${viewport.height}` : 'viewport unavailable'
  console.error(`Plan comparison failed · ${current} · ${size}`)
  if (errors.length) console.error('Page errors or blocked requests', errors)
  // Diagnostics are best effort. Keep the original assertion and stack even on a page crash.
  if (page && !page.isClosed()) {
    const path = 'test-results/plan-comparison.png'
    try {
      const measurements = await page.evaluate(() => ({
        scrollY,
        bodyWidth: document.body.scrollWidth,
        font: getComputedStyle(document.body).fontFamily,
        focus: document.activeElement?.id || document.activeElement?.tagName,
        firstAction: document.querySelector('.action')?.getBoundingClientRect().toJSON(),
      }))
      console.error('Page measurements', measurements)
    } catch (cause) {
      console.error('Could not measure page', cause.message)
    }
    try {
      await page.screenshot({ path, fullPage: true })
      console.error('Failure screenshot', path)
    } catch (cause) {
      console.error('Could not capture screenshot', cause.message)
    }
  }
  throw error
} finally {
  await browser.close()
}
