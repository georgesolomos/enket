import { expect, type Page } from '@playwright/test'
import { accessible, textSizes } from '../showcase/fixture.ts'
import { test, button, enter } from './fixture.ts'

async function fits(page: Page) {
  const clipped = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'html,main,header,article,button,summary,label,dt,dd,h1,h2,h3,p,dialog',
      ),
    ]
      // The compact heading is deliberately screen-reader only.
      .filter((el) => !(el.clientWidth === 1 && getComputedStyle(el).clipPath === 'inset(50%)'))
      .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.tagName + '.' + el.className),
  )
  expect(clipped).toEqual([])
}

test('Entry validation, pick focus, announcements, and controls remain usable offline', async ({
  page,
  site,
}) => {
  await accessible(page)
  await button(page, 'Compare plans').press('Enter')
  await expect(page.getByRole('alert')).toHaveCount(3)
  await expect(page.getByRole('textbox', { name: 'Postcode' })).toBeFocused()
  await enter(page, '5000')
  await expect(page.getByRole('heading', { name: 'Compare plans' })).toBeFocused()
  await page.context().setOffline(true)
  await expect(page.getByRole('region', { name: 'Plan picks' })).toHaveAttribute(
    'aria-live',
    'polite',
  )
  const free = button(page, 'Free charging')
  if (test.info().project.use.hasTouch) await free.tap()
  else await free.press('Space')
  await expect(page.locator('.matches[aria-live=polite]')).toContainText('6 of 9 plans')
  await expect(page.locator('.matches')).toBeInViewport()
  await button(page, 'Open Reward details · Winter').press('Enter')
  await expect(button(page, 'Reward')).toBeFocused()
  await expect(page.getByLabel('Charging instructions')).toContainText('2.19 kWh')
  await accessible(page)
  await button(page, 'Close details for Reward').press('Enter')
  await expect(button(page, 'Reward')).toBeFocused()
  for (const name of [
    'Change home',
    'No controlled load',
    'Shortlist Reward',
    'Reward',
    'Free charging',
    'Evening boost',
    'System settings',
    'Adjust preferences',
  ]) {
    const box = await button(page, name).boundingBox()
    expect(box?.height, name).toBeGreaterThanOrEqual(44)
    expect(box?.width, name).toBeGreaterThanOrEqual(44)
  }
  await button(page, 'Add my current plan').press('Enter')
  await expect(page.getByRole('combobox', { name: 'Retailer' })).toBeFocused()
  await accessible(page)
  await page.keyboard.press('Escape')
  await expect(button(page, 'Add my current plan')).toBeFocused()
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

test('At 320 px the entry, results, and expanded plan reflow at twice normal size', async ({
  page,
  site,
}) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await checkReflow(page)
  await enter(page, '5000')
  await button(page, 'Reward').click()
  await button(page, 'Calculations').click()
  await checkReflow(page)
  await accessible(page)
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})

async function checkReflow(page: Page) {
  for (const { px, family } of textSizes(true)) {
    await page.evaluate(
      ({ px, family }) => {
        document.documentElement.style.fontSize = px + 'px'
        for (const el of document.querySelectorAll<HTMLElement>('.enket'))
          el.style.fontFamily = family
      },
      { px, family },
    )
    await fits(page)
  }
}

test('The rates note leaves the shortlist and clear actions unobstructed', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await expect(page.getByRole('article')).toHaveCount(9)
  const rates = page.getByRole('combobox', { name: 'Usage rates' })
  for (const width of [1434, 1217, 1200, 689, 688, 640, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    const shortcut = (await button(page, 'No controlled load').boundingBox())!
    const settings = (await page.getByRole('group', { name: 'Comparison settings' }).boundingBox())!
    expect(
      shortcut.y + shortcut.height <= settings.y || shortcut.x + shortcut.width <= settings.x,
      'Controlled load overlaps settings at ' + width,
    ).toBe(true)
    for (const filter of ['Free charging', 'Clear filters']) {
      const covered = await page
        .locator('section[aria-label="Plan comparison"]')
        .evaluate((section) => {
          const note = section.querySelector('.caption')!.getBoundingClientRect()
          return [...section.querySelectorAll('button')]
            .filter((button) => {
              const box = button.getBoundingClientRect()
              return (
                box.width &&
                box.bottom > note.top &&
                box.top < note.bottom &&
                box.right > note.left &&
                box.left < note.right
              )
            })
            .map((button) => button.textContent?.trim())
        })
      expect(covered, 'Overlapping buttons at ' + width).toEqual([])
      const control = button(page, filter)
      const menu = (await rates.boundingBox())!
      const target = (await control.boundingBox())!
      expect(menu.height).toBeGreaterThanOrEqual(44)
      expect(menu.y + menu.height <= target.y || menu.x + menu.width <= target.x).toBe(true)
      await control.click()
      await expect(page.getByRole('article')).toHaveCount(filter === 'Free charging' ? 6 : 9)
    }
  }
  expect(page.url()).toBe(site.url + '#postcode=5000&solar=10&battery=32')
})
