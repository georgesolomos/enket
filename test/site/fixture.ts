import { test as base, expect } from '@playwright/test'
import { assets } from '../../site/build.ts'
import { australianEdition } from '../fixtures/australia.ts'
import { household } from './page.ts'

const origin = 'https://enket.test'
const built = assets()
type Network = {
  stall?: () => Promise<void>
  offline: boolean
  redirect: boolean
  paths: string[]
  files: Map<string, string>
}
export const test = base.extend<{ net: Network; home: ReturnType<typeof household> }>({
  net: [
    async ({ context, page }, use) => {
      const net: Network = {
        offline: false,
        redirect: false,
        paths: [],
        files: await australianEdition(),
      }
      const unexpected: string[] = []
      page.on('pageerror', () => unexpected.push('page error'))
      page.on('console', (msg) => {
        if (!['error', 'warning'].includes(msg.type()) || msg.text().includes('private-marker'))
          unexpected.push('console')
      })
      await page.clock.setFixedTime(new Date('2026-12-29T04:00:00Z'))
      await context.route('**/*', async (route) => {
        const req = route.request()
        const path = req.url().slice(origin.length)
        const app = await built
        const body = app.get(path === '/' ? '/index.html' : path) ?? net.files.get(path)
        net.paths.push(path)
        if (
          net.offline ||
          !req.url().startsWith(origin + '/') ||
          body === undefined ||
          req.method() !== 'GET' ||
          req.postData() !== null ||
          req.headers()['referer'] ||
          JSON.stringify(req.headers()).includes('private-marker')
        ) {
          unexpected.push('unexpected request')
          return route.abort()
        }
        if (net.stall && path === '/v1/latest.json') await net.stall()
        if (net.redirect && path === '/v1/latest.json')
          return route.fulfill({ status: 302, headers: { location: 'https://other.test/' } })
        const contentType =
          (
            {
              '/': 'text/html',
              '/style.css': 'text/css',
              '/app.js': 'text/javascript',
              '/worker.js': 'text/javascript',
            } as Record<string, string>
          )[path] ?? 'application/json'
        return route.fulfill({ body, contentType: contentType + '; charset=utf-8' })
      })
      await page.goto(origin + '/')
      await use(net)
      expect(page.url()).toBe(origin + '/')
      expect(unexpected).toEqual([])
    },
    { auto: true },
  ],
  home: async ({ page }, use) => use(household(page)),
})
export { expect }
