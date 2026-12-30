import { householdJourneys } from '../helpers/households.ts'
import { expect, test, type Page } from '@playwright/test'
import { accessible, open, textSizes } from './fixture.ts'

const story = 'examples-landing-page--first-visit'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const postcode = (page: Page) => page.getByRole('textbox', { name: 'Postcode' })
const compare = (page: Page) => button(page, 'Compare plans')
const picks = (page: Page) => page.getByRole('region', { name: 'Plan picks' })
function ownership(page: Page, equipment: 'solar' | 'battery', owned: boolean) {
  const group = page.getByRole('group', {
    name: equipment === 'solar' ? 'Do you have solar?' : 'Do you have a battery?',
  })
  return group.getByRole('radio', { name: owned ? 'Yes' : 'No' })
}

householdJourneys((page) => open(page, story))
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
