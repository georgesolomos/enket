import { chromium, type LaunchOptions } from 'playwright-core'

// Use Playwright defaults for offline fixtures on disposable GitHub runners.
export function chromiumOptions(env: NodeJS.ProcessEnv = process.env): LaunchOptions {
  return env['RUNNER_ENVIRONMENT'] === 'github-hosted' ? {} : { chromiumSandbox: true }
}

export function launchTestBrowser() {
  return chromium.launch(chromiumOptions())
}
