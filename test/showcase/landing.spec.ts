import { expect, test, type Page } from '@playwright/test'
import { accessible, open, textSizes } from './fixture.ts'

const story = 'examples-landing-page--first-visit'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const postcode = (page: Page) => page.getByRole('textbox', { name: 'Postcode' })
const compare = (page: Page) => button(page, 'Compare plans')
const picks = (page: Page) => page.getByRole('region', { name: 'Plan picks' })
const seasons = (page: Page) => page.getByRole('region', { name: 'Cost by season' })
const plan = (page: Page, name: string) => page.getByRole('article', { name, exact: true })

async function expectEnketHeader(page: Page) {
  const logo = page.getByRole('banner').getByRole('img', { name: 'Enket', exact: true })
  await expect(logo).toBeVisible()
  await logo.evaluate((image: HTMLImageElement) => image.decode())
}

function ownership(page: Page, equipment: 'solar' | 'battery', owned: boolean) {
  const group = page.getByRole('group', {
    name: equipment === 'solar' ? 'Do you have solar?' : 'Do you have a battery?',
  })
  return group.getByRole('radio', { name: owned ? 'Yes' : 'No' })
}

async function start(page: Page, solar: boolean, battery: boolean) {
  const offline = await open(page, story)
  const url = page.url()
  await expectEnketHeader(page)
  await expect(postcode(page)).toHaveValue('')
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  await expect(page.getByRole('button')).toHaveCount(1)
  await postcode(page).fill('5000')
  for (const [equipment, owned] of [
    ['solar', solar],
    ['battery', battery],
  ] as const) {
    const answer = ownership(page, equipment, owned)
    if (test.info().project.use.hasTouch) await answer.tap()
    else await answer.press('Space')
  }
  await expect(page.getByRole('spinbutton')).toHaveCount(Number(solar) + Number(battery))
  for (const size of await page.getByRole('spinbutton').all()) await expect(size).toHaveValue('')
  await expect(compare(page)).toBeInViewport({ ratio: 1 })
  if (test.info().project.use.hasTouch) await compare(page).tap()
  else await compare(page).press('Enter')
  await expect(page.getByRole('heading', { name: 'Compare plans' })).toBeFocused()
  await expectEnketHeader(page)
  await expect(page.getByRole('banner')).toContainText('5000 · SA Power Networks')
  await expect(page.locator('.home')).toHaveText(
    (solar ? '10 kW solar' : 'No solar') +
      ' · ' +
      (battery ? '32 kWh usable battery' : 'No battery') +
      ' · Local time',
  )
  await expect(page.locator('.saving')).toHaveCount(0)
  await expect(button(page, 'Add my current plan')).toBeVisible()
  const balanced = page.getByRole('radio', { name: 'Balanced' })
  if (battery) await expect(balanced).toBeChecked()
  else await expect(balanced).toHaveCount(0)
  await expect(button(page, 'Battery preferences')).toHaveCount(Number(battery))
  await expect(button(page, 'Evening boost')).toHaveCount(Number(solar && battery))
  await expect(plan(page, 'Base').locator('.track strong')).toHaveText(
    solar ? ['Buy', 'Sell'] : ['Buy'],
  )
  if (!solar) await expect(page.locator('.track strong').filter({ hasText: 'Sell' })).toHaveCount(0)
  return () => {
    expect(page.url()).toBe(url)
    offline()
  }
}

async function pin(page: Page, name: string) {
  await button(page, 'Add my current plan').click()
  await page.getByRole('combobox').selectOption({ label: 'example' })
  await page.getByRole('button', { name: new RegExp('Use ' + name) }).click()
}

test('Both · the seasonal picks and a conditional reference follow the submitted home', async ({
  page,
}) => {
  const done = await start(page, true, true)
  await expect(picks(page).locator('dd')).toHaveText([/Export.*312.88/, /Export/, /Reward/])
  await button(page, 'Shortlist Export').click()
  await button(page, 'Shortlist Reward').click()
  await pin(page, 'Managed')
  await expect(picks(page)).toContainText('Yearly saving unavailable')
  await expect(seasons(page)).toContainText('Reward costs $101.15 less than Export over winter')
  await expect(seasons(page)).not.toContainText('Managed')
  await expect(plan(page, 'Managed')).toContainText('remote control')
  await picks(page)
    .getByRole('button', { name: /Reward details · Winter/ })
    .click()
  const reward = plan(page, 'Reward')
  await expect(reward.getByLabel('Charging instructions')).toContainText('Charge 2.19 kWh')
  await expect(reward).toContainText('Sell 10.81 kWh per summer day and 0.78 kWh per winter day')
  await button(page, 'Calculations').click()
  const sales = reward.getByRole('row', { name: /Stored solar sold/ })
  await expect(sales.getByRole('cell')).toHaveText(['10.81 kWh', '0.78 kWh'], {
    useInnerText: true,
  })
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('Space')
  await expect(sales).toContainText('21.63 kWh')
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(sales).toHaveCount(0)
  await expect(reward).not.toContainText(/Sell [\d.]+ kWh per/)
  await button(page, 'Change home').click()
  await expect(postcode(page)).toBeFocused()
  await expect(page.getByRole('spinbutton').first()).toHaveValue('')
  await compare(page).click()
  await expect(button(page, 'Shortlist · 2')).toBeVisible()
  await expect(page.locator('.reference')).toContainText('Managed')
  await expect(page.getByRole('radio', { name: 'Set and forget' })).toBeChecked()
  done()
})

test('Battery only · decline a refill and keep the household share', async ({ page }) => {
  const done = await start(page, false, true)
  await expect(seasons(page)).toContainText('Base and Free tie for the lowest yearly cost.')
  await button(page, 'Free').click()
  const free = plan(page, 'Free')
  await expect(free.getByLabel('Charging instructions')).toContainText('5.2 kWh')
  await button(page, 'Battery preferences').click()
  await page.getByRole('radio', { name: 'Never' }).check()
  await expect(free.getByLabel('Charging instructions')).toHaveCount(0)
  await expect(free.getByLabel('For this home')).toContainText('18.8 kWh in winter')
  await expect(page.getByRole('slider', { name: /stored solar/ })).toHaveCount(0)
  done()
})

test('Solar only · direct export can reverse the choice without storage', async ({ page }) => {
  const done = await start(page, true, false)
  await expect(page.locator('.boost')).toHaveCount(0)
  await pin(page, 'Base')
  const row = plan(page, 'Export')
  await expect(seasons(page)).toContainText('Export costs $586.09 less than Base over the year.')
  await expect(row).toContainText('$586.09 less')
  await button(page, 'System settings').click()
  await expect(page.getByRole('slider', { name: 'Minimum battery charge' })).toHaveCount(0)
  await page.getByRole('spinbutton', { name: 'Grid export in kW' }).fill('0')
  await expect(row).toContainText('$40.15 more')
  await expect(seasons(page)).toContainText('Discount costs $138.80 less than Base over the year.')
  await expect(picks(page)).toContainText('Base')
  await button(page, 'Export').click()
  await expect(row).toContainText('Direct solar')
  await expect(row).not.toContainText('battery charging')
  await accessible(page)
  done()
})

test('Neither · inspect free house use, supply, and the peak purchase price', async ({ page }) => {
  const done = await start(page, false, false)
  // $5.5044 and $5.50 look equal per day. The extra 0.44¢ matters over 183 days.
  await expect(seasons(page)).toContainText('Base costs $0.81 less than Discount over winter')
  await button(page, 'Free window').click()
  await button(page, 'Free').click()
  const free = plan(page, 'Free')
  await expect(free).toContainText('4 kWh in summer · 18.8 kWh in winter')
  await expect(free).toContainText('$1/day plus GST')
  await expect(free).toContainText('40¢')
  await button(page, 'Calculations').click()
  await expect(free).not.toContainText(/battery|inverter|solar/i)
  await expect(plan(page, 'Reward')).toContainText('Requires a battery and solar')
  await button(page, 'Household settings').click()
  for (const name of ['Any', 'Unsure'])
    await expect(page.getByRole('radio', { name, exact: true })).toBeChecked()
  await expect(page.getByRole('slider')).toHaveCount(4)
  await accessible(page)
  done()
})

test('Validation focuses the first error and never substitutes Adelaide for a different postcode', async ({
  page,
}) => {
  const offline = await open(page, story)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await accessible(page)
  await compare(page).press('Enter')
  await expect(page.getByRole('alert')).toHaveCount(3)
  await expect(postcode(page)).toBeFocused()
  await postcode(page).fill('0800')
  await postcode(page).press('Enter')
  await expect(ownership(page, 'solar', true)).toBeFocused()
  await page.keyboard.press('Space')
  await ownership(page, 'battery', false).check()
  const size = page.getByRole('spinbutton')
  await size.fill('1.0000000001')
  await size.press('Enter')
  await expect(size).toBeFocused()
  await expect(size).toHaveAttribute('aria-invalid', 'true')
  await size.fill('6.65')
  await size.press('Enter')
  await expect(postcode(page)).toBeFocused()
  await expect(postcode(page)).toHaveValue('0800')
  await expect(postcode(page)).toHaveAccessibleDescription(/5000, 2113, 6725, 0872, or 2648/)
  await expect(picks(page)).toHaveCount(0)
  await accessible(page)
  await postcode(page).fill('5000')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await postcode(page).press('Enter')
  await expect(page.locator('.home')).toContainText('6.65 kW solar · No battery')
  offline()
})

test('Change home retains drafts, resizes the reserve, and ignores hidden equipment and filters', async ({
  page,
}) => {
  const done = await start(page, true, true)
  await button(page, 'System settings').click()
  await page.getByRole('slider', { name: 'Minimum battery charge' }).fill('20')
  await button(page, 'Evening boost').click()
  await button(page, 'Change home').click()
  const solar = page.getByRole('spinbutton', { name: 'Solar capacity in kW' })
  const battery = page.getByRole('spinbutton', { name: 'Usable battery capacity in kWh' })
  await solar.fill('6.6')
  await battery.fill('13.5')
  await compare(page).click()
  await expect(page.locator('.home')).toContainText('6.6 kW solar · 13.5 kWh usable battery')
  await expect(page.getByRole('slider', { name: 'Minimum battery charge' })).toHaveAttribute(
    'aria-valuetext',
    '20%, 2.7 kWh of 13.5 kWh',
  )
  await page.getByRole('spinbutton', { name: 'Grid export in kW' }).fill('-1')
  await expect(page.getByRole('button', { name: /System settings/ })).toContainText('Check limits')
  await button(page, 'Household settings').click()
  await expect(page.getByText('6.6 kW system')).toBeVisible()
  await button(page, 'Change home').click()
  await battery.fill('0')
  await ownership(page, 'battery', false).check()
  await ownership(page, 'solar', false).check()
  await compare(page).click()
  await expect(page.locator('.home')).toContainText('No solar · No battery')
  await expect(button(page, 'System settings')).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(9)
  await expect(picks(page)).toContainText('$1,908.21/year')
  await button(page, 'Change home').click()
  await ownership(page, 'solar', true).check()
  await ownership(page, 'battery', true).check()
  await expect(solar).toHaveValue('6.6')
  await expect(battery).toHaveAttribute('aria-invalid', 'true')
  await solar.fill('')
  await battery.fill('')
  await compare(page).click()
  await expect(page.locator('.home')).toContainText('10 kW solar · 32 kWh usable battery')
  await page.getByRole('button', { name: /System settings/ }).click()
  await expect(page.getByRole('spinbutton', { name: 'Grid export in kW' })).toHaveAttribute(
    'aria-invalid',
    'false',
  )
  await expect(page.getByRole('slider', { name: 'Minimum battery charge' })).toHaveAttribute(
    'aria-valuetext',
    '20%, 6.4 kWh of 32 kWh',
  )
  done()
})

test('Entry fits a narrow phone with enlarged text and fallback fonts', async ({ page }, info) => {
  const phone = !!info.project.use.hasTouch
  const offline = await open(page, story, phone)
  await page.setViewportSize({ width: 320, height: 844 })
  await ownership(page, 'solar', true).check()
  await ownership(page, 'battery', true).check()
  for (const { px, family } of textSizes(phone)) {
    const issues = await page.evaluate(
      ({ px, family }) => {
        document.documentElement.style.fontSize = px + 'px'
        document.querySelector<HTMLElement>('.enket')!.style.fontFamily = family
        return [
          ...document.querySelectorAll('html,header,main,.entry-row,button,input,label,small'),
        ]
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.tagName)
      },
      { px, family },
    )
    expect(issues).toEqual([])
  }
  await accessible(page)
  offline()
})

test('A held current plan leaves the two starred alternatives comparable', async ({ page }) => {
  const done = await start(page, true, true)
  await pin(page, 'Managed')
  await button(page, 'Shortlist Export').click()
  await button(page, 'Shortlist Reward').click()
  await button(page, 'Shortlist · 2').click()
  await button(page, 'Compare shortlisted plans').click()
  const table = page.getByRole('table', { name: 'Shortlisted plans' })
  await expect(table).toContainText('$343.13 less')
  await expect(table).not.toContainText('Managed')
  await button(page, 'Summer').click()
  await page.getByRole('radio', { name: 'Maximise earnings' }).press('Space')
  await expect(table).toContainText('21.63 kWh')
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(table).not.toContainText('21.63 kWh')
  await button(page, 'Back to shortlist').click()
  await expect(picks(page)).toContainText('Yearly saving unavailable')
  done()
})

test('Solar alone compares direct exports against a starred current plan', async ({ page }) => {
  const done = await start(page, true, false)
  await pin(page, 'Base')
  await button(page, 'Shortlist Export').click()
  await button(page, 'Shortlist Base').click()
  await button(page, 'Shortlist · 2').click()
  await button(page, 'Compare shortlisted plans').click()
  const table = page.getByRole('table', { name: 'Shortlisted plans' })
  await expect(table).toContainText('$586.09 less')
  await expect(table).toContainText('Direct solar')
  await expect(table).not.toContainText(/Charge in free hours|Grid charging|Stored solar rate/)
  await button(page, 'System settings').click()
  await page.getByRole('spinbutton', { name: 'Grid export in kW' }).fill('0')
  await expect(
    table
      .getByRole('row', { name: /Yearly estimate/ })
      .getByRole('cell')
      .last(),
  ).toContainText('$40.15 less over the year · Close estimate')
  done()
})

for (const battery of [true, false]) {
  test(
    (battery ? 'Battery only' : 'Neither') +
      ' · the shortlist preserves household use in free hours',
    async ({ page }) => {
      const done = await start(page, false, battery)
      await button(page, 'Shortlist Base').click()
      await button(page, 'Shortlist Free').click()
      await button(page, 'Shortlist · 2').click()
      await button(page, 'Compare shortlisted plans').click()
      const table = page.getByRole('table', { name: 'Shortlisted plans' })
      await button(page, 'Summer').click()
      await expect(
        table.getByRole('row', { name: /Home in free hours/ }).getByRole('cell'),
      ).toHaveText(['4 kWh', '4 kWh'])
      await button(page, 'Summer').click()
      await button(page, 'Winter').click()
      await expect(
        table.getByRole('row', { name: /Home in free hours/ }).getByRole('cell'),
      ).toHaveText(['18.8 kWh', '18.8 kWh'])
      await expect(table).not.toContainText(/Direct solar|Export credits|Stored solar sold/)
      if (battery) {
        await expect(table).toContainText('5.2 kWh')
        await button(page, 'Battery preferences').click()
        await page.getByRole('radio', { name: 'Never' }).check()
        await expect(table).not.toContainText('5.2 kWh')
        await expect(table).toContainText('18.8 kWh')
      } else
        await expect(table).not.toContainText(
          /Charge in free hours|Grid charging|Stored solar rate/,
        )
      done()
    },
  )
}
