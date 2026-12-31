import { test, expect } from '@playwright/test'
import { accessible, open, textSizes } from './fixture.ts'

for (const [story, labels] of [
  ['buy', ['Free', 'Low', 'Ordinary', 'Peak']],
  ['buy-and-sell', ['Free', 'Low', 'Ordinary', 'Peak', 'Export boost', 'No rate shown']],
  ['gaps', ['Free', 'Ordinary', 'Peak', 'No rate shown']],
  ['disputed-hours', ['No rate shown', 'Price unconfirmed']],
  ['multiple-plans', ['Free', 'Ordinary', 'Peak', 'No rate shown', 'Price unconfirmed']],
] as const) {
  test('Price legend · ' + story, async ({ page }) => {
    const offline = await open(page, 'components-price-legend--' + story)
    const legend = page.getByRole('group', { name: 'Price legend' })
    await expect(legend.getByText('¢/kWh')).toHaveCount(story === 'disputed-hours' ? 0 : 1)
    for (const label of labels) await expect(legend.getByText(label, { exact: true })).toBeVisible()
    await expect(legend.locator('i')).toHaveCount(labels.length)
    await accessible(page)
    offline()
  })
}

test('Buy and Sell share exact hours, prices and legend colours', async ({ page }) => {
  const offline = await open(page, 'components-timeline--buy-and-sell')
  const tracks = page.locator('.track')
  await expect(tracks.locator('strong')).toHaveText(['Buy', 'Sell', 'Stored'])
  await expect(tracks.nth(1)).toMatchAriaSnapshot('- text: /00:00–24:00.*4¢/')
  await expect(tracks.first()).toMatchAriaSnapshot(
    '- text: /11:00–15:00.*0¢.*24 kWh shared daily.*excess price unknown/',
  )
  await expect(tracks.last()).toMatchAriaSnapshot('- text: /18:00–21:00.*26¢.*15 kWh.*then 4¢/')
  await expect(page.locator('.band.boost')).toHaveAttribute('title', /18:00–21:00.*26¢/)
  for (const style of ['free', 'low', 'ordinary', 'peak', 'boost']) {
    const colour = await page
      .locator('.legend i.' + style)
      .evaluate((e) => getComputedStyle(e).backgroundColor)
    await expect(page.locator('.band.' + style).first()).toHaveCSS('background-color', colour)
  }
  await accessible(page)
  offline()
})

test('Free stays inside its hours and the full allowance remains available', async ({
  page,
}, info) => {
  const phone = info.project.name === 'phone'
  const offline = await open(page, 'components-timeline--buy', phone)
  const band = page.locator('.band.free')
  const label = band.locator('.allowance')
  // A four-hour window takes one sixth of the rail. The two tight widths
  // put the band just above the old cutoffs for one and two lines.
  for (const size of textSizes(phone)) {
    await page.locator('#storybook-root').evaluate((root, { px, family }) => {
      document.documentElement.style.fontSize = px + 'px'
      root.style.fontFamily = family
    }, size)
    for (const width of [312, 390, 576, 700]) {
      await page.setViewportSize({ width: (width * size.px) / 16, height: 844 })
      await expect(label).toBeVisible()
      if (width >= 390) await expect(label.getByText('24 kWh')).toBeVisible()
      const bounds = await band.boundingBox()
      const text = await label.boundingBox()
      if (!bounds || !text) throw Error('Missing free window or label')
      expect(text.x).toBeGreaterThanOrEqual(bounds.x - 1)
      expect(text.x + text.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1)
    }
  }
  await expect(band).toHaveAttribute('title', /24 kWh shared daily/)
  await expect(page.locator('.track')).toMatchAriaSnapshot(
    '- text: /11:00–15:00.*24 kWh shared daily/',
  )
  offline()
})

test('Stripes leave gaps between priced hours without inventing an export rate', async ({
  page,
}) => {
  const offline = await open(page, 'components-timeline--gaps')
  await expect(page.locator('.track strong')).toHaveText(['Buy'])
  await expect(page.locator('.track')).toMatchAriaSnapshot(
    '- text: /04:00–06:00.*29.59¢.*No rate shown for 06:00–11:00, 15:00–16:00, 20:00–24:00/',
  )
  await expect(page.locator('.rail')).toHaveCSS('background-image', /repeating-linear-gradient/)
  await accessible(page)
  offline()
})

test('A listed window without a confirmed price stays marked on a phone', async ({ page }) => {
  const offline = await open(page, 'components-timeline--disputed-hours')
  await page.setViewportSize({ width: 320, height: 844 })
  await expect(page.locator('.band.missing')).toHaveCSS('border-style', 'dashed')
  await expect(page.locator('.band.missing').getByText('?')).toBeVisible()
  await expect(page.locator('.track')).toMatchAriaSnapshot(
    '- text: /11:00–14:00.*Price unconfirmed/',
  )
  await expect(page.locator('#storybook-root')).not.toContainText(/Free|¢|\$/)
  await accessible(page)
  offline()
})

test('Local time ticks align with both price tracks at each label density', async ({
  page,
}, info) => {
  const offline = await open(
    page,
    'components-timeline--buy-and-sell',
    info.project.name === 'phone',
  )
  const axis = page.getByRole('img', { name: 'Local time from midnight to midnight' })
  for (const [width, size, expected] of [
    [1000, 16, 9],
    [390, 16, 5],
    [390, 32, 3],
    [320, 32, 2],
  ] as const) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate((px) => (document.documentElement.style.fontSize = px + 'px'), size)
    await expect(axis.locator('span:visible')).toHaveCount(expected)
    const issues = await axis.evaluate((root) => {
      const problems: string[] = []
      const scale = root.getBoundingClientRect()
      let end = scale.left
      for (const tick of root.querySelectorAll('span')) {
        const rect = tick.getBoundingClientRect()
        if (!rect.width) continue
        const label = tick.textContent
        const hour = label === 'Noon' ? 12 : Number(label?.slice(0, 2))
        let position = rect.left + rect.width / 2
        if (hour === 0) position = rect.left
        if (hour === 24) position = rect.right
        if (Math.abs(position - (scale.left + (scale.width * hour) / 24)) > 1)
          problems.push('misaligned ' + label)
        if (rect.left < end - 1 || rect.right > scale.right + 1) problems.push('overlap ' + label)
        end = rect.right
      }
      for (const rail of document.querySelectorAll('.rail')) {
        const rect = rail.getBoundingClientRect()
        if (Math.abs(rect.left - scale.left) > 1 || Math.abs(rect.right - scale.right) > 1)
          problems.push('rail')
      }
      for (const element of document.querySelectorAll('.legend,.band,.track strong,html')) {
        if (element.scrollWidth > element.clientWidth + 1)
          problems.push('overflow ' + element.className)
      }
      return problems
    })
    expect(issues).toEqual([])
  }
  offline()
})
