import { expect } from '@playwright/test'
import { test, button, enter } from './fixture.ts'

for (const solar of [true, false])
  for (const battery of [true, false]) {
    test(`Automatically resume exact stars offline with solar ${solar} and battery ${battery}`, async ({
      page,
      site,
    }) => {
      await enter(page, '5000', solar, battery)
      const forget = button(page, 'Forget this home')
      await expect(page.getByRole('banner')).toContainText('Forget this home')
      await expect(page.getByRole('checkbox', { name: 'Remember on this device' })).toHaveCount(0)
      await button(page, 'Shortlist Base').click()
      await button(page, 'System settings').click()
      await page.getByRole('spinbutton', { name: 'Grid import in kW' }).fill('7')
      await expect(page.locator('.example')).toHaveAttribute('aria-busy', 'false')
      const link = page.url()
      await page.goto(site.url)
      await expect(button(page, 'Shortlist Base')).toHaveAttribute('aria-pressed', 'true')
      await button(page, 'System settings Edited').click()
      await expect(page.getByRole('spinbutton', { name: 'Grid import in kW' })).toHaveValue('7')
      await page.context().setOffline(true)
      await button(page, 'Change home').click()
      await button(page, 'Resume saved home').click()
      await expect(button(page, 'Shortlist Base')).toHaveAttribute('aria-pressed', 'true')
      await page.context().setOffline(false)
      await page.reload()
      await expect(button(page, 'Shortlist Base')).toHaveAttribute('aria-pressed', 'true')
      expect(page.url()).toBe(link)
      await forget.click()
      await expect(forget).toHaveCount(0)
      await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('')
      await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
      await page.reload()
      await expect(button(page, 'Compare plans')).toBeVisible()
      expect(await page.evaluate(() => localStorage.length)).toBe(0)
    })
  }

test('An unavailable star cannot select a new offer or a different home', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await button(page, 'Shortlist Base').click()
  const link = site.url + '#postcode=5000&solar=10&battery=32'
  await page.goto('about:blank')
  await page.goto(link)
  await expect(button(page, 'Shortlist Base')).toHaveAttribute('aria-pressed', 'false')
  await expect(button(page, 'Forget this home')).toHaveCount(0)
  await button(page, 'Shortlist Reward').click()
  await page.goto(site.url + '#postcode=6000&solar=0&battery=0')
  await expect(page.getByRole('banner')).toContainText('6000')
  await page.goto(site.url)
  await expect(button(page, 'Shortlist Base')).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, 'Shortlist Reward')).toHaveAttribute('aria-pressed', 'false')
  await page.evaluate(() => {
    const record = JSON.parse(localStorage.getItem('enket.home')!)
    record.starred = ['a'.repeat(64)]
    record.hiddenRetailers = ['former-brand']
    localStorage.setItem('enket.home', JSON.stringify(record))
  })
  await page.reload()
  await expect(
    page.getByText('A shortlisted version is no longer available for this supply.'),
  ).toBeVisible()
  await expect(button(page, 'Shortlist Base')).toHaveAttribute('aria-pressed', 'false')
})

test('A failed save leaves the comparison usable and reports failure', async ({ page, site }) => {
  await enter(page, '5000')
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError')
    }
  })
  await button(page, 'Shortlist Base').click()
  await expect(page.getByText(/Changes weren’t saved/)).toBeVisible()

  await expect(button(page, 'Shortlist · 1')).toBeVisible()
  expect(page.url()).toContain(site.url)
})

test('A stored exclusion and bill return together with the hidden star intact', async ({
  page,
  site,
}) => {
  await enter(page, '5000')
  await button(page, 'Add my current plan').click()
  await button(page, 'Enter or edit rates').click()
  await page.getByRole('textbox', { name: 'Plan name' }).fill('Home tariff')
  await page.getByRole('textbox', { name: 'Daily supply' }).fill('1.22')
  await page.getByRole('textbox', { name: 'Ordinary rate' }).fill('30')
  await page.getByRole('textbox', { name: 'Solar feed-in' }).fill('4')
  await button(page, 'Use household rates').click()
  await button(page, 'Shortlist Base').click()
  await button(page, 'Retailers').click()
  await page.getByRole('checkbox', { name: 'Example (8)' }).uncheck()
  await button(page, 'Done').click()
  await expect(page.locator('.example')).toHaveAttribute('aria-busy', 'false')
  await page.goto(site.url)
  await expect(button(page, 'Retailers · 1 hidden')).toBeVisible()
  await expect(page.locator('.reference')).toContainText('Home tariff')
  await expect(page.getByRole('article')).toHaveCount(0)
  await button(page, 'Show all plans').click()
  await expect(button(page, 'Shortlist Base')).toHaveAttribute('aria-pressed', 'true')
})

for (const value of ['{', '{"version":99}', null]) {
  test(
    'An unreadable record leaves a fresh comparison usable · ' + String(value),
    async ({ page, site }) => {
      await page.addInitScript((raw) => {
        if (raw === null)
          Object.defineProperty(window, 'localStorage', {
            get() {
              throw new DOMException('Blocked', 'SecurityError')
            },
          })
        else localStorage.setItem('enket.home', raw)
      }, value)
      await page.goto(site.url)
      await expect(button(page, 'Resume saved home')).toHaveCount(0)
      await enter(page, '5000')
      await expect(button(page, 'Base')).toBeVisible()
      if (value === null) await expect(page.getByText(/Changes weren’t saved/)).toBeVisible()
      else await expect(button(page, 'Forget this home')).toBeVisible()
    },
  )
}

test('Forgetting also clears a comparison open in another tab', async ({ page, site, context }) => {
  await enter(page, '5000')
  await page.getByRole('radio', { name: 'Set and forget' }).press('Space')
  await expect(page.locator('.example')).toHaveAttribute('aria-busy', 'false')
  const other = await context.newPage()
  await other.goto(site.url)
  await expect(other.getByRole('radio', { name: 'Set and forget' })).toBeChecked()
  await button(other, 'Forget this home').click()
  await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('')
  await other.close()
  await enter(page, '6000', false, false)
  await expect(page.getByRole('banner')).toContainText('6000')
  await page.reload()
  await expect(page.getByRole('banner')).toContainText('6000')
  await button(page, 'Forget this home').click()
  await expect(page.getByRole('textbox', { name: 'Postcode' })).toHaveValue('')
})

test('A saved home still needs the network confirmed', async ({ page, site }) => {
  await enter(page, '2113')
  expect(page.url()).toBe(site.url)
  await page.getByRole('radio', { name: 'Ausgrid' }).check()
  await button(page, 'Compare plans').click()
  await expect(button(page, 'Forget this home')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Forget this home')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Ausgrid' })).not.toBeChecked()
  await page.getByRole('radio', { name: 'Endeavour' }).check()
  await button(page, 'Compare plans').click()
  await expect(page.getByRole('banner')).toContainText('Endeavour')
})
