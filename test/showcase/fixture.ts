/// <reference lib="dom" />
import { expect, type Page } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import axe from 'axe-core'

const origin = 'https://showcase.test'
const root = '.enket/storybook'
const font = 'node_modules/@fontsource-variable/nunito-sans'

export async function open(page: Page, story: string, fallback = false) {
  // Discovery runs before the Storybook setup project, including on a clean checkout.
  const files = new Set(readdirSync(root, { recursive: true, encoding: 'utf8' }))
  const requests: string[] = []
  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  await page.route('**/*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const file = url.pathname.slice(1)
    requests.push(file)
    if (url.origin !== origin || request.method() !== 'GET' || !files.has(file)) {
      failures.push(request.url())
      return route.abort()
    }
    if (fallback && file.endsWith('.woff2')) return route.abort()
    return route.fulfill({ path: root + '/' + file })
  })
  await page.goto(origin + '/iframe.html?viewMode=story&id=' + story)
  await expect(page.locator('#storybook-root > :visible').first()).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const fonts = requests.filter((f) => f.startsWith('assets/') && f.endsWith('.woff2'))
  expect(fonts).toHaveLength(1)
  expect(readFileSync(root + '/' + fonts[0])).toEqual(
    readFileSync(font + '/files/nunito-sans-latin-wght-normal.woff2'),
  )
  expect(readFileSync(root + '/nunito-sans-OFL.txt', 'utf8')).toBe(
    readFileSync(font + '/LICENSE', 'utf8'),
  )
  expect(await page.evaluate(() => document.fonts.check('700 16px "Enket Nunito Sans"'))).toBe(
    !fallback,
  )
  expect(failures).toEqual([])
  const count = requests.length
  await page.context().setOffline(true)
  return () => {
    expect(failures).toEqual([])
    expect(requests).toHaveLength(count)
  }
}

// Keep the normal system fallback as well as a wider face on macOS and Linux.
export function textSizes(phone: boolean) {
  const sizes = [16, 32].map((px) => ({ px, family: '' }))
  if (!phone) return sizes
  const wide = sizes.map(({ px }) => ({
    px,
    family: 'Verdana, "DejaVu Sans", system-ui, sans-serif',
  }))
  return [...wide, ...sizes]
}

export async function expectOptionsToFit(page: Page) {
  // A native select can clip its label without reporting horizontal overflow.
  for (const select of await page.locator('#storybook-root select:visible').all()) {
    const extra = await select.evaluate((field: HTMLSelectElement) => {
      const probe = field.cloneNode(true) as HTMLSelectElement
      probe.style.cssText = 'position:absolute;visibility:hidden;width:max-content;max-width:none'
      field.after(probe)
      const difference = probe.offsetWidth - field.offsetWidth
      probe.remove()
      return difference
    })
    expect(extra, 'clipped option').toBeLessThanOrEqual(1)
  }
}

export async function accessible(page: Page) {
  await page.evaluate(axe.source)
  const violations = await page.evaluate(async () => {
    const result = await axe.run(document.querySelector('.enket')!, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'],
      },
      // axe disables the WCAG 2.2 target size rule by default.
      rules: { 'target-size': { enabled: true } },
    })
    return result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
  })
  expect(violations).toEqual([])
}

// Read native fields without submitting any data or needing a page story.
export function fields(page: Page) {
  return page.locator('#storybook-root').evaluate((root) => {
    const form = document.createElement('form')
    form.append(root.cloneNode(true))
    // Cloning loses custom validity. Read it from the live controls.
    return {
      valid: form.checkValidity() && !root.querySelector(':invalid'),
      values: Object.fromEntries(new FormData(form)),
    }
  })
}
