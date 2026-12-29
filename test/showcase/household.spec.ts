import { expect, test, type Page } from '@playwright/test'
import { accessible, open } from './fixture.ts'

const story = 'components-household-rates--'
const edit = 'Change current plan'
const manual = 'Enter or edit rates'

function editor(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'My household rates' })
  return {
    dialog,
    title: dialog.getByRole('textbox', { name: 'Plan name' }),
    supply: dialog.getByRole('textbox', { name: 'Daily supply ($/day)' }),
    ordinary: dialog.getByRole('textbox', { name: 'Ordinary rate ($/kWh)' }),
    evening: dialog.getByRole('textbox', { name: 'Rate ($/kWh)', exact: true }),
    credit: dialog.getByRole('textbox', { name: 'Solar feed-in ($/kWh)' }),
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
  await expect(dialog).toContainText('dollars including GST')
  await expect(evening).toHaveCount(0)
  await expect(credit).toHaveAccessibleDescription(/unknown.*confirmed zero/)
  await expect(supply).toHaveAttribute('inputmode', 'decimal')
  await title.fill('<img src="private-marker">')
  await page.keyboard.press('Tab')
  await expect(supply).toBeFocused()
  await supply.fill('1.25')
  await ordinary.fill('0.30000001')
  await accessible(page)
  if (info.project.use.hasTouch) await save.tap()
  else await ordinary.press('Enter')
  const summary = page.getByRole('status')
  await expect(summary).toContainText('Household rates · <img src="private-marker">')
  await expect(summary).toContainText('Supply $1.25/day · Ordinary $0.30000001/kWh')
  await expect(summary).not.toContainText('16:00')
  await expect(summary).toContainText('Solar feed-in unknown')
  await expect(page.getByRole('button', { name: edit })).toBeFocused()
  await accessible(page)
  await page.getByRole('button', { name: edit }).click()
  await expect(title).toBeFocused()
  await expect(ordinary).toHaveValue('0.30000001')
  await expect(credit).toHaveValue('')
  await credit.fill('0')
  await dialog.getByText('Add time period · Buy').click()
  await dialog.getByLabel('From', { exact: true }).fill('16:00')
  await dialog.getByLabel('Until', { exact: true }).fill('20:00')
  await evening.fill('0.45')
  await save.click()
  await expect(summary).toContainText('Solar feed-in $0/kWh')
  await expect(summary).toContainText('16:00–20:00 · $0.45/kWh')
  await expect(summary).not.toContainText('unknown')
  await expect(page).toHaveURL(url)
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
  await expect(credit).toHaveAccessibleDescription(/8 after/)
  await accessible(page)
  await title.fill('Example')
  await save.click()
  await expect(ordinary).toBeFocused()
  await ordinary.fill('0.35')
  await credit.fill('')
  await expect(dialog.getByRole('alert')).toHaveCount(0)
  await save.click()
  await expect(page.getByRole('status')).toContainText('Supply $0/day')
  offline()
})

test('Household rates · safe prefill stops after a failed search in either mode', async ({
  page,
}) => {
  const offline = await open(page, story + 'compatible-plan')
  const { title, supply, ordinary, evening, credit, back } = editor(page)
  await expect(title).toHaveValue('Flat')
  await expect(supply).toHaveValue('1')
  await expect(ordinary).toHaveValue('0.30')
  await expect(evening).toHaveValue('0.40')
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
  await expect(ordinary).toHaveValue('')
  await back.click()
  await search.getByText('Find by plan ID').click()
  await expect(search.getByRole('textbox')).toHaveValue('missing@EME')
  await search.getByRole('combobox').selectOption({ label: 'Other' })
  await search.getByText(manual).click()
  await expect(supply).toHaveValue('')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('status')).toContainText('example · Flat')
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
  await expect(dialog).toContainText('free hours')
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
  await ordinary.fill('0.31')
  await save.click()
  const change = page.getByRole('button', { name: edit })
  await expect(page.getByRole('status')).not.toContainText('Solar')
  await change.click()
  await ordinary.fill('1')
  await page.keyboard.press('Escape')
  await expect(change).toBeFocused()
  await change.press('Enter')
  await expect(ordinary).toHaveValue('0.31')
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
  await expect(credit).toHaveValue('0.07')
  await back.click()
  await page.getByRole('combobox').selectOption('example')
  await page.getByRole('button', { name: /Use Flat/ }).click()
  await expect(page.getByRole('status')).toContainText('example · Flat')
  await expect(page.getByRole('status')).not.toContainText('My bill')
  offline()
})

for (const state of ['invalid', 'edit', 'unknown-credit', 'zero-credit', 'timed-bill']) {
  test(
    'Household rates · ' + state + ' at narrow widths and doubled text',
    async ({ page }, info) => {
      const offline = await open(page, story + state, info.project.name === 'phone')
      if (state === 'invalid' || state === 'edit') await expect(editor(page).dialog).toBeVisible()
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 844 })
        for (const size of [16, 32]) {
          const issues = await page.locator('#storybook-root').evaluate((root, px) => {
            document.documentElement.style.fontSize = px + 'px'
            const problems: string[] = []
            for (const e of [
              document.documentElement,
              root,
              ...root.querySelectorAll('dialog,form,div,button,label,input,p'),
            ]) {
              if (!e.clientWidth) continue
              if (e.scrollWidth > e.clientWidth + 1) problems.push('overflow ' + e.tagName)
              if (e.matches('button,input') && e.getBoundingClientRect().height < 44)
                problems.push('small target ' + e.tagName)
            }
            return problems
          }, size)
          expect(issues).toEqual([])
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
  await dialog.getByText('Exact hours and rates').click()
  await expect(details).toContainText('16:00–21:00 · 55¢')
  await expect(details).toContainText('18:00–21:00 · 25¢')
  await dialog.getByLabel('Preview local day').selectOption({ label: 'Saturday' })
  await expect(details).not.toContainText('55¢')
  await expect(details).toContainText('25¢')
  await accessible(page)
  await dialog.getByLabel('From', { exact: true }).nth(2).fill('13:00')
  await save.click()
  await expect(dialog.getByRole('alert')).toContainText('overlap')
  await dialog.getByText('Remove Buy period 3').click()
  await save.click()
  await expect(page.getByRole('status')).toContainText('24 kWh, then $0.30')
  offline()
})
