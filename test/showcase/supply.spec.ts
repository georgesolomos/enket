import { expect, test, type Page } from '@playwright/test'
import { accessible, open, textSizes } from './fixture.ts'

const postcode = (page: Page) => page.getByRole('textbox', { name: 'Postcode' })
const compare = (page: Page) => page.getByRole('button', { name: 'Compare plans', exact: true })
const change = (page: Page) => page.getByRole('button', { name: 'Change home' })
const header = (page: Page) => page.getByRole('banner')
const network = (page: Page) => page.getByRole('heading', { name: /Which electricity network/ })
const town = (page: Page) => page.getByRole('checkbox', { name: 'My home is on the town supply' })
const unsupported = 'Enket doesn’t cover this postcode'
const missingPlans = 'No reviewed plans for this network'

async function start(page: Page, code: string) {
  const offline = await open(page, 'examples-landing-page--first-visit')
  const url = page.url()
  await postcode(page).fill(code)
  for (const equipment of ['solar', 'battery']) {
    await page
      .getByRole('group', { name: new RegExp(equipment) })
      .getByRole('radio', { name: 'Yes' })
      .check()
  }
  await compare(page).press('Enter')
  return () => {
    expect(page.url()).toBe(url)
    offline()
  }
}

async function expectGap(page: Page, heading: string, code: string) {
  await expect(page.getByRole('heading', { name: heading })).toBeFocused()
  const main = page.getByRole('main')
  await expect(main).toContainText('Postcode ' + code)
  await expect(main).toContainText('Fictional example')
  await expect(main).toContainText('What to check')
  await expect(main).toContainText('ask your retailer')
  await expect(main).not.toContainText(/Shortlist|Base|Export|Reward|\$/)
  await expect(page.getByRole('article')).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('button')).toHaveCount(1)
  await expect(change(page)).toBeVisible()
}

test('A valid unsupported postcode keeps its leading zero and the home draft', async ({ page }) => {
  const done = await start(page, '0872')
  await expectGap(page, unsupported, '0872')
  await expect(page.getByRole('main')).toContainText('supply address on your bill')
  await accessible(page)
  await page.keyboard.press('Tab')
  await expect(change(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(postcode(page)).toBeFocused()
  await expect(postcode(page)).toHaveValue('0872')
  await expect(postcode(page)).toHaveAttribute('aria-invalid', 'false')
  await expect(page.getByRole('radio', { checked: true, name: 'Yes' })).toHaveCount(2)
  const sizes = page.getByRole('spinbutton')
  await expect(sizes).toHaveCount(2)
  await expect(sizes.first()).toHaveValue('')
  await expect(sizes.last()).toHaveValue('')
  done()
})

test('A listed network without reviews differs from an offer missing its price unit', async ({
  page,
}) => {
  const done = await start(page, '2648')
  const farWest = 'Essential Energy Far West'
  const standard = 'Essential Energy Standard'
  const other = 'Essential Energy'
  for (const name of [standard, other, farWest]) {
    await expect(network(page)).toBeFocused()
    await expect(page.getByRole('radio')).toHaveCount(3)
    await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
    await page.getByRole('radio', { name, exact: true }).check()
    await compare(page).click()
    if (name === farWest) break
    await expectGap(page, missingPlans, '2648')
    await expect(page.getByRole('main')).toContainText('Enket lists ' + name + ' for 2648')
    await expect(page.getByRole('main')).toContainText('distributor on your bill')
    if (test.info().project.use.hasTouch) await change(page).tap()
    else await change(page).click()
    await expect(postcode(page)).toBeFocused()
    const solar = page.getByRole('spinbutton').first()
    if (name === standard) await solar.fill('6.65')
    else await expect(solar).toHaveValue('6.65')
    await compare(page).click()
  }
  await expect(header(page)).toContainText('2648 · ' + farWest)
  await expect(page.getByRole('main')).toContainText('6.65 kW solar · 32 kWh usable battery')
  await expect(page.getByRole('article')).toContainText('Ordinary supply')
  await expect(page.getByRole('article')).toContainText(/price unit/i)
  await expect(page.getByRole('main')).not.toContainText(/No reviewed plans|\$/)
  done()
})

test('One postcode leads to different offers only after an explicit network choice', async ({
  page,
}) => {
  const done = await start(page, '2113')
  await expect(network(page)).toBeFocused()
  const ausgrid = page.getByRole('radio', { name: 'Ausgrid' })
  const endeavour = page.getByRole('radio', { name: 'Endeavour' })
  await expect(page.getByRole('radio')).toHaveCount(2)
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  await expect(page.getByRole('article')).toHaveCount(0)
  await compare(page).click()
  await expect(ausgrid).toBeFocused()
  await expect(ausgrid).toHaveAccessibleDescription(/Choose your electricity network/)
  await accessible(page)
  await ausgrid.press('Space')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await ausgrid.press('Enter')
  await expect(header(page)).toContainText('2113 · Ausgrid')
  await expect(page.getByRole('heading', { name: 'Compare plans' })).toBeFocused()
  await expect(page.getByRole('article')).toContainText('TIMER')
  await expect(page.getByRole('article').locator('dt')).toHaveText([
    '29 Dec 2026',
    '12 Jan 2027',
    '12 June 2027',
  ])
  await expect(page.getByRole('article').locator('dd span')).toHaveText([
    '12:00–15:00 listed',
    '11:00–14:00 conditional',
    '12:00–15:00 listed',
    '11:00–14:00 conditional',
    '11:00–14:00 listed',
    '11:00–14:00 conditional',
  ])
  await expect(page.getByRole('region', { name: 'Plan picks' })).toHaveCount(0)
  await accessible(page)
  await change(page).click()
  await expect(postcode(page)).toBeFocused()
  await compare(page).click()
  await expect(network(page)).toBeFocused()
  await endeavour.check()
  await compare(page).click()
  await expect(header(page)).toContainText('2113 · Endeavour')
  await expect(page.getByRole('article')).toContainText('Ordinary supply')
  await expect(page.getByRole('article')).toContainText(/price unit/i)
  await expect(page.getByRole('main')).not.toContainText(/TIMER|\$/)
  done()
})

test('The only distributor still needs confirmation of town supply', async ({ page }) => {
  const done = await start(page, '6725')
  await expect(
    page.getByRole('heading', { name: 'Is your home on the town supply?' }),
  ).toBeFocused()
  await expect(page.getByText('Town supply only', { exact: true })).toBeVisible()
  await expect(town(page)).not.toBeChecked()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await compare(page).click()
  await expect(town(page)).toBeFocused()
  await expect(town(page)).toHaveAccessibleDescription(/Confirm/)
  await expect(page.getByRole('article')).toHaveCount(0)
  await accessible(page)
  if (test.info().project.use.hasTouch) await town(page).tap()
  else await town(page).press('Space')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await compare(page).click()
  await expect(header(page)).toContainText('6725 · Horizon Power')
  await expect(page.getByRole('main')).toContainText('10 kW solar · 32 kWh usable battery')
  await expect(page.getByRole('article')).toContainText('One price')
  await expect(page.getByRole('article').locator('dd')).toHaveText([
    '$4.98',
    '$4.98',
    '$5.14',
    '$3.52',
  ])
  await expect(page.getByRole('article')).toContainText('Horizon Power · Town supply only')
  await expect(page.getByRole('article')).toContainText('Yearly estimate unavailable')
  await accessible(page)
  done()
})

test('Change home retains the equipment draft and clears each previous supply answer', async ({
  page,
}) => {
  const done = await start(page, '2113')
  await page.getByRole('radio', { name: 'Ausgrid' }).check()
  await change(page).click()
  await expect(postcode(page)).toBeFocused()
  await expect(page.getByRole('spinbutton').first()).toHaveValue('')
  await page.getByRole('spinbutton').first().fill('6.65')
  await postcode(page).fill('6725')
  await compare(page).click()
  await expect(town(page)).not.toBeChecked()
  await town(page).check()
  await compare(page).click()
  await expect(header(page)).toContainText('Horizon Power')
  await expect(page.getByRole('main')).toContainText('6.65 kW solar')
  await change(page).click()
  await expect(page.getByRole('spinbutton').first()).toHaveValue('6.65')
  await postcode(page).fill('2113')
  await compare(page).click()
  await expect(network(page)).toBeFocused()
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  await expect(page.getByRole('article')).toHaveCount(0)
  await change(page).click()
  await postcode(page).fill('5000')
  await compare(page).click()
  await expect(header(page)).toContainText('5000 · SA Power Networks')
  await expect(page.getByRole('article')).toHaveCount(9)
  await expect(page.getByRole('region', { name: 'Cost by season' })).toBeVisible()
  await change(page).click()
  await postcode(page).fill('6725')
  await compare(page).click()
  await expect(town(page)).not.toBeChecked()
  await expect(page.getByRole('article')).toHaveCount(0)
  done()
})

test('Returning to Adelaide restores the exact reference and stars only on that supply', async ({
  page,
}) => {
  const done = await start(page, '5000')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Shortlist Export').click()
  await button('Shortlist Reward').click()
  await button('Add my current plan').click()
  await page.getByRole('combobox', { name: 'Retailer' }).selectOption({ label: 'Example' })
  await page.getByRole('button', { name: /Use Base/ }).click()
  await change(page).click()
  await postcode(page).fill('2113')
  await compare(page).click()
  await page.getByRole('radio', { name: 'Endeavour' }).check()
  await compare(page).click()
  await expect(header(page)).toContainText('Endeavour')
  await expect(page.getByRole('main')).not.toContainText(/Shortlist|Base|Export|Reward|\$/)
  await change(page).click()
  await postcode(page).fill('0872')
  await compare(page).click()
  await expectGap(page, unsupported, '0872')
  await change(page).click()
  await postcode(page).fill('5000')
  await compare(page).click()
  await expect(page.getByRole('heading', { name: 'Compare plans' })).toBeFocused()
  await expect(button('Shortlist · 2')).toBeVisible()
  await expect(page.locator('.reference')).toContainText('Base')
  await expect(page.getByRole('region', { name: 'Cost by season' })).toContainText(
    'Reward costs $101.15 less than Export over winter',
  )
  done()
})

for (const [story, control, action] of [
  ['choose-network', (page: Page) => page.getByRole('radio', { name: 'Ausgrid' }), compare],
  ['confirm-town', town, compare],
  [
    'unsupported-postcode',
    (page: Page) => page.getByRole('heading', { name: unsupported }),
    change,
  ],
  ['no-reviewed-plans', (page: Page) => page.getByRole('heading', { name: missingPlans }), change],
] as const) {
  test(story + ' fits a narrow phone with enlarged text', async ({ page }, info) => {
    const phone = !!info.project.use.hasTouch
    const offline = await open(page, 'examples-landing-page--' + story, phone)
    await expect(control(page)).toBeVisible()
    await expect(action(page)).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 320, height: 844 })
    for (const size of textSizes(phone)) {
      const issues = await page.evaluate(({ px, family }) => {
        document.documentElement.style.fontSize = px + 'px'
        document.querySelector<HTMLElement>('.enket')!.style.fontFamily = family
        return [...document.querySelectorAll('html,header,main,h1,h2,p,fieldset,label,button')]
          .filter(
            (el) =>
              el.clientWidth &&
              (el.scrollWidth > el.clientWidth + 1 ||
                (el.matches('button,label') && el.getBoundingClientRect().height < 44)),
          )
          .map((el) => el.tagName)
      }, size)
      expect(issues).toEqual([])
    }
    await accessible(page)
    offline()
  })
}
