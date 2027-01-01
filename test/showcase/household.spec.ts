import { expect, test, type Page, type Locator } from '@playwright/test'
import { accessible, expectOptionsToFit, open, textSizes } from './fixture.ts'

const story = 'components-household-rates--'
const edit = 'Change current plan'
const manual = 'Enter or edit rates'

function editor(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'My household rates' })
  return {
    dialog,
    title: dialog.getByRole('textbox', { name: 'Plan name' }),
    supply: dialog.getByRole('textbox', { name: 'Daily supply ($/day)' }),
    ordinary: dialog.getByRole('textbox', { name: 'Ordinary rate (¢/kWh)' }),
    evening: dialog.getByRole('textbox', { name: 'Rate (¢/kWh)', exact: true }),
    credit: dialog.getByRole('textbox', { name: 'Solar feed-in (¢/kWh)' }),
    save: dialog.getByRole('button', { name: 'Use household rates' }),
    back: dialog.getByRole('button', { name: 'Back to plan search' }),
  }
}

test('Household rates · enter a bill, then confirm a zero export credit offline', async ({
  page,
}, info) => {
  const offline = await open(page, story + 'from-bill')
  const url = page.url()
  const { dialog, title, supply, ordinary, evening, credit, save } = editor(page)
  await expect(title).toBeFocused()
  await expect(dialog).toContainText('Enter 30 for 30¢ per kWh')
  await expect(dialog.getByText('Include GST in supply and buy rates.')).toBeVisible()
  await expect(evening).toHaveCount(0)
  await expect(credit).toHaveAccessibleDescription(/unknown.*confirmed zero/)
  await expect(supply).toHaveAttribute('inputmode', 'decimal')
  await title.fill('<img src="private-marker">')
  await page.keyboard.press('Tab')
  await expect(supply).toBeFocused()
  await supply.fill('1.25')
  await ordinary.fill('30.000001')
  await accessible(page)
  if (info.project.use.hasTouch) await save.tap()
  else await ordinary.press('Enter')
  const summary = page.getByRole('status')
  await expect(summary).toContainText('Household rates · <img src="private-marker">')
  await expect(summary).toContainText('Supply $1.25/day · Ordinary 30¢/kWh')
  await expect(summary).not.toContainText('16:00')
  await expect(summary).toContainText('Solar feed-in unknown')
  await expect(page.getByRole('button', { name: edit })).toBeFocused()
  await accessible(page)
  await page.getByRole('button', { name: edit }).click()
  await expect(title).toBeFocused()
  await expect(ordinary).toHaveValue('30.000001')
  await expect(credit).toHaveValue('')
  await credit.fill('0')
  await dialog.getByRole('button', { name: 'Add time period · Buy' }).click()
  await dialog.getByLabel('From', { exact: true }).fill('16:00')
  await dialog.getByLabel('Until', { exact: true }).fill('20:00')
  await evening.fill('45')
  await save.click()
  await expect(summary).toContainText('Solar feed-in 0¢/kWh')
  await expect(summary).toContainText('16:00–20:00 · 45¢/kWh')
  await expect(summary).not.toContainText('unknown')
  await expect(page).toHaveURL(url)
  offline()
})

test('Household rates · display rounded prices and reopen the exact bill offline', async ({
  page,
}) => {
  const offline = await open(page, story + 'from-bill')
  const { dialog, supply, ordinary, credit, save } = editor(page)
  await supply.fill('1.2356')
  await ordinary.fill('27.354')
  await credit.fill('0.001')
  const preview = dialog.getByRole('complementary', { name: 'Your electricity rates' })
  await preview.getByText('Hours and rates').click()
  await expect(preview).toContainText('Daily supply $1.24')
  await expect(preview).toContainText('<0.01¢/kWh')
  await save.click()
  const summary = page.getByRole('status')
  await expect(summary).toContainText('Supply $1.24/day · Ordinary 27.35¢/kWh')
  await expect(summary).toContainText('Solar feed-in <0.01¢/kWh')
  await page.getByRole('button', { name: edit }).click()
  await expect(supply).toHaveValue('1.2356')
  await expect(ordinary).toHaveValue('27.354')
  await expect(credit).toHaveValue('0.001')
  offline()
})

test('Household rates · explain errors beside fields and focus the first remaining error', async ({
  page,
}) => {
  const offline = await open(page, story + 'invalid')
  const { dialog, title, supply, ordinary, evening, credit, save } = editor(page)
  await expect(supply).toBeFocused()
  await expect(supply).toHaveAccessibleDescription('Enter the daily supply charge.')
  await expect(ordinary).toHaveAccessibleDescription('Enter the ordinary rate.')
  await title.fill('  ')
  await supply.fill('0')
  await ordinary.fill('0.00')
  await expect(evening).toHaveCount(0)
  await credit.fill('0.000000001')
  await save.click()
  await expect(title).toBeFocused()
  await expect(title).toHaveAccessibleDescription(/Enter a name/)
  await expect(supply).toHaveAttribute('aria-invalid', 'false')
  await expect(ordinary).toHaveAccessibleDescription(/positive amount/)
  await expect(credit).toHaveAccessibleDescription(/6 after/)
  await accessible(page)
  await title.fill('Example')
  await save.click()
  await expect(ordinary).toBeFocused()
  await ordinary.fill('35')
  await credit.fill('')
  await expect(dialog.getByRole('alert')).toHaveCount(0)
  await save.click()
  await expect(page.getByRole('status')).toContainText('Supply $0.00/day')
  offline()
})

test('Household rates · safe prefill stops after a failed search in either mode', async ({
  page,
}) => {
  const offline = await open(page, story + 'compatible-plan')
  const { title, supply, evening, credit, back } = editor(page)
  await expect(title).toHaveValue('Flat')
  await expect(supply).toHaveValue('1')
  await expect(page.getByLabel('All other times (¢/kWh)')).toHaveValue('30')
  await page.getByRole('button', { name: /Buy period 1/ }).click()
  await expect(evening).toHaveValue('40')
  await expect(credit).toHaveValue('')
  await back.click()
  const search = page.getByRole('dialog', { name: 'My current plan' })
  await expect(search.getByRole('combobox')).toBeFocused()
  await search.getByText('Find by plan ID').click()
  await search.getByRole('textbox').fill('missing@EME')
  await expect(search.getByRole('status')).toContainText('No match')
  await search.getByText('Search by name').click()
  await search.getByText(manual).click()
  await expect(title).toHaveValue('My plan')
  await expect(supply).toHaveValue('')
  await expect(editor(page).ordinary).toHaveValue('')
  await back.click()
  await search.getByText('Find by plan ID').click()
  await expect(search.getByRole('textbox')).toHaveValue('missing@EME')
  await search.getByRole('combobox').selectOption({ label: 'Other' })
  await search.getByText(manual).click()
  await expect(supply).toHaveValue('')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('status')).toContainText('Example · Flat')
  offline()
})

test('Household rates · free hours stay out of the editor and cancellation keeps the catalogue choice', async ({
  page,
}) => {
  const offline = await open(page, story + 'free-hours')
  const { dialog, supply, ordinary, evening, credit } = editor(page)
  await expect(evening).toHaveCount(0)
  for (const field of [supply, ordinary]) await expect(field).toHaveValue('')
  await expect(credit).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: /Buy period/ })).toHaveCount(0)
  await supply.fill('2')
  await dialog.getByText('Cancel').click()
  await expect(page.getByRole('button', { name: edit })).toBeFocused()
  await expect(page.getByRole('status')).toContainText('Wattle · Sun Saver')
  await expect(page.getByRole('status')).toContainText('00124@EME · From 1 Dec 2026')
  offline()
})

test('Household rates · edit, cancel, reopen and clear without solar', async ({ page }) => {
  const offline = await open(page, story + 'without-solar')
  const { dialog, credit, ordinary, supply, save } = editor(page)
  await expect(credit).toHaveCount(0)
  await supply.fill('1.20')
  await ordinary.fill('31')
  await save.click()
  const change = page.getByRole('button', { name: edit })
  await expect(page.getByRole('status')).not.toContainText('Solar')
  await change.click()
  await ordinary.fill('1')
  await page.keyboard.press('Escape')
  await expect(change).toBeFocused()
  await change.press('Enter')
  await expect(ordinary).toHaveValue('31')
  await dialog.getByText('Clear current plan').click()
  await expect(page.getByRole('button', { name: 'Add my current plan' })).toBeFocused()
  await expect(page.getByRole('status')).toBeEmpty()
  offline()
})

test('Household rates · a moved supply cannot bring its prices to the new address', async ({
  page,
}) => {
  const offline = await open(page, story + 'other-supply')
  await expect(page.getByRole('status')).toContainText('unavailable here')
  await expect(page.getByRole('status')).not.toContainText('1.25')
  await page.getByRole('button', { name: edit }).click()
  await page.getByText(manual).click()
  await expect(editor(page).supply).toHaveValue('')
  offline()
})

test('Household rates · choose a catalogue version instead of saved rates', async ({ page }) => {
  const offline = await open(page, story + 'edit')
  const { credit, back } = editor(page)
  await expect(credit).toHaveValue('7')
  await back.click()
  await page.getByRole('combobox').selectOption('example')
  await page.getByRole('button', { name: /Use Flat/ }).click()
  await expect(page.getByRole('status')).toContainText('Example · Flat')
  await expect(page.getByRole('status')).not.toContainText('My bill')
  offline()
})

for (const state of [
  'invalid',
  'edit',
  'unknown-credit',
  'zero-credit',
  'timed-bill',
  'free-allowance',
  'overnight',
]) {
  test(
    'Household rates · ' + state + ' at narrow widths and doubled text',
    async ({ page }, info) => {
      const offline = await open(page, story + state, info.project.name === 'phone')
      if (state === 'overnight') await expect(page.getByLabel('Preview local day')).toBeVisible()
      if (state === 'free-allowance')
        await expect(page.getByLabel('Then (¢/kWh)')).toHaveValue('30')
      if (state === 'invalid' || state === 'edit') await expect(editor(page).dialog).toBeVisible()
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 })
        for (const size of textSizes(info.project.name === 'phone')) {
          const issues = await page.locator('#storybook-root').evaluate((root, { px, family }) => {
            root.style.fontFamily = family
            document.documentElement.style.fontSize = px + 'px'
            const problems: string[] = []
            for (const e of [
              document.documentElement,
              root,
              ...root.querySelectorAll('dialog,form,div,button,label,input,p,select'),
            ]) {
              if (!e.clientWidth) continue
              if (e.scrollWidth > e.clientWidth + 1) problems.push('overflow ' + e.tagName)
              const target = e.matches('input[type=radio]') ? e.closest('label')! : e
              if (e.matches('button,input,select') && target.getBoundingClientRect().height < 44)
                problems.push('small target ' + e.tagName)
            }
            return problems
          }, size)
          expect(issues, JSON.stringify(size)).toEqual([])
          await expectOptionsToFit(page)
        }
      }
      await accessible(page)
      offline()
    },
  )
}

test('Rate field · a supply amount keeps leading zeroes and its listed precision', async ({
  page,
}) => {
  const offline = await open(page, 'components-rate-field--daily-supply')
  const input = page.getByRole('textbox', { name: 'Daily supply ($/day)' })
  await expect(input).toHaveJSProperty('required', true)
  await expect(input).toHaveValue('1.2345')
  await input.fill('0.00123000')
  await expect(input).toHaveValue('0.00123000')
  await accessible(page)
  offline()
})
test('Timed bill · weekday and weekend preview, overlap recovery and offline save', async ({
  page,
}) => {
  const offline = await open(page, story + 'timed-bill')
  const { dialog, save } = editor(page)
  const details = dialog.locator('details')
  await dialog.getByText('Hours and rates').click()
  await expect(details).toContainText('16:00–21:00 · 55¢')
  await expect(details).toContainText('18:00–21:00 · 25¢')
  await dialog.getByRole('radio', { name: 'Weekend' }).check()
  await expect(details).not.toContainText('55¢')
  await expect(details).toContainText('25¢')
  await accessible(page)
  await dialog.getByText('Hours and rates').click()
  await dialog.getByRole('button', { name: /Buy period 3/ }).click()
  await dialog.getByLabel('From', { exact: true }).fill('13:00')
  await save.click()
  await expect(dialog.getByRole('alert')).toContainText('overlap')
  await dialog.getByRole('button', { name: 'Remove Buy period 3' }).click()
  await save.click()
  await expect(page.getByRole('status')).toContainText('24 kWh, then 30¢')
  offline()
})

test('Timed bill · the preview stays visible and matches each period colour', async ({
  page,
}, info) => {
  const offline = await open(page, story + 'timed-bill')
  const { dialog, title } = editor(page)
  const preview = dialog.getByRole('complementary')
  const box = (await preview.boundingBox())!
  const name = (await title.boundingBox())!
  if (info.project.use.hasTouch) expect(box.y + box.height).toBeLessThan(name.y)
  else expect(box.x).toBeGreaterThan(name.x + name.width)
  for (const style of ['free', 'peak', 'low', 'boost']) {
    const swatch = dialog.locator('.swatch.' + style)
    const band = preview.locator('.band.' + style)
    const colour = await band.evaluate((el) => getComputedStyle(el).backgroundColor)
    await expect(swatch).toHaveCSS('background-color', colour)
  }
  const sell = dialog.getByRole('button', { name: /^Sell period 1/ })
  if (info.project.use.hasTouch) await sell.tap()
  else await sell.click()
  const from = dialog.getByLabel('From', { exact: true })
  await expect(from).toBeFocused()
  await expect(preview).toBeInViewport({ ratio: 1 })
  if (info.project.use.hasTouch) {
    const sticky = (await preview.boundingBox())!
    expect((await from.boundingBox())!.y).toBeGreaterThanOrEqual(sticky.y + sticky.height)
  }
  await dialog.getByLabel('Rate (¢/kWh)', { exact: true }).fill('4.5')
  await expect(sell).toContainText('4.5¢')
  await expect(preview).toContainText('18:00–21:00 · 4.5¢')
  await expect(preview.locator('.boost')).toHaveCount(0)
  await expect(sell.locator('.ordinary')).toHaveCount(1)
  await preview.getByText('Hours and rates').click()
  await expect(preview.locator('details p').first()).toBeInViewport({ ratio: 1 })
  offline()
})

test('Period editor · a free purchase requires a choice and a valid cap survives reopening', async ({
  page,
}) => {
  const offline = await open(page, story + 'edit')
  const { dialog, evening, save } = editor(page)
  const add = dialog.getByRole('button', { name: 'Add time period · Buy' })
  await add.click()
  const from = dialog.getByLabel('From', { exact: true })
  await expect(from).toBeFocused()
  await from.fill('10:30')
  await dialog.getByLabel('Until', { exact: true }).fill('12:00')
  await evening.fill('0')
  const done = dialog.getByRole('button', { name: 'Done' })
  await done.click()
  await expect(dialog.getByRole('alert')).toContainText('No cap')
  await expect(dialog.getByRole('complementary')).toContainText('excludes the unfinished period')
  await expect(dialog.getByRole('radio', { name: 'No cap' })).toBeFocused()
  await dialog.getByRole('radio', { name: 'Set a limit' }).check()
  await dialog.getByLabel('First (kWh)').fill('12.5')
  await dialog.getByLabel('Then (¢/kWh)').fill('32.500001')
  await accessible(page)
  await done.click()
  const summary = dialog.getByRole('button', { name: /Buy period 1/ })
  await expect(summary).toBeFocused()
  await expect(summary).toContainText('10:30–12:00')
  await expect(summary).toContainText('First 12.5 kWh, then 32.5¢/kWh')
  await save.click()
  await page.getByRole('button', { name: edit }).click()
  await summary.click()
  await expect(dialog.getByLabel('Then (¢/kWh)')).toHaveValue('32.500001')
  await dialog.getByRole('radio', { name: 'No cap' }).check()
  await dialog.getByRole('button', { name: /Buy period 2/ }).click()
  await expect(summary).toHaveAttribute('aria-expanded', 'false')
  await expect(summary).toContainText('No cap')
  await expect(evening).toHaveValue('45')
  await expect(dialog.getByRole('radio')).toHaveCount(0)
  await dialog.getByRole('button', { name: /Add a cap/ }).click()
  await expect(dialog.getByLabel('First (kWh)')).toBeVisible()
  await dialog.getByRole('button', { name: 'Remove cap' }).click()
  await save.click()
  await expect(page.getByRole('status')).toContainText('No cap')
  offline()
})

test('Overnight · Friday carries into Saturday and daily rates need no day selector', async ({
  page,
}) => {
  const offline = await open(page, story + 'overnight')
  const { dialog } = editor(page)
  const select = dialog.getByLabel('Preview local day')
  const preview = dialog.getByRole('complementary')
  await select.selectOption({ label: 'Saturday' })
  await expect(preview).toContainText('00:00–06:00 · 15¢')
  await expect(preview).not.toContainText('22:00–24:00 · 15¢')
  await select.selectOption({ label: 'Sunday' })
  await expect(preview).not.toContainText('15¢')
  await dialog.getByRole('button', { name: /Buy period 1/ }).click()
  await expect(dialog).toContainText('Ends the next day')
  await dialog.getByRole('combobox', { name: 'Days', exact: true }).selectOption('daily')
  await expect(select).toHaveCount(0)
  await expect(preview.getByRole('radio')).toHaveCount(0)
  await expect(preview).toContainText('22:00–24:00 · 15¢')
  offline()
})

for (const action of ['Done', 'Use household rates']) {
  test('Period errors identify the exact field on ' + action, async ({ page }) => {
    const offline = await open(page, story + 'edit')
    const { dialog, evening } = editor(page)
    await dialog.getByRole('button', { name: 'Add time period · Buy' }).click()
    const from = dialog.getByLabel('From', { exact: true })
    const until = dialog.getByLabel('Until', { exact: true })
    const noCap = dialog.getByRole('radio', { name: 'No cap' })
    const first = dialog.getByLabel('First (kWh)')
    const then = dialog.getByLabel('Then (¢/kWh)')
    async function invalid(field: Locator, reason: RegExp) {
      await dialog.getByRole('button', { name: action }).click()
      await expect(field).toBeFocused()
      await expect(field).toHaveAttribute('aria-invalid', 'true')
      await expect(field).toHaveAccessibleDescription(reason)
    }
    await evening.fill('15')
    await from.fill('11:00')
    await invalid(until, /end time/)
    await until.fill('11:00')
    await invalid(until, /different/)
    await until.fill('15:00')
    await evening.fill('-1')
    await invalid(evening, /rate/)
    await evening.fill('0')
    await invalid(noCap, /No cap/)
    await expect(from).not.toHaveAttribute('aria-invalid', 'true')
    await dialog.getByRole('radio', { name: 'Set a limit' }).check()
    await invalid(first, /kWh/)
    await first.fill('10')
    await invalid(then, /excess rate/)
    await accessible(page)
    offline()
  })
}

test('Saving a paid period clears No cap and returning to free hours needs a new choice', async ({
  page,
}) => {
  const offline = await open(page, story + 'edit')
  const { dialog, evening, save } = editor(page)
  await dialog.getByRole('button', { name: 'Add time period · Buy' }).click()
  await dialog.getByLabel('From', { exact: true }).fill('11:00')
  await dialog.getByLabel('Until', { exact: true }).fill('15:00')
  await evening.fill('0')
  const noCap = dialog.getByRole('radio', { name: 'No cap' })
  await noCap.check()
  await evening.fill('15')
  await dialog.getByRole('button', { name: 'Done' }).click()
  const summary = dialog.getByRole('button', { name: /Buy period 1/ })
  await expect(summary).toContainText('15¢')
  await expect(summary).not.toContainText('No cap')
  await save.click()
  await page.getByRole('button', { name: edit }).click()
  await expect(summary).not.toContainText('No cap')
  await summary.click()
  await evening.fill('0')
  await expect(noCap).not.toBeChecked()
  await save.click()
  await expect(noCap).toBeFocused()
  offline()
})
