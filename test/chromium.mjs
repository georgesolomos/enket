import { chromium } from 'playwright-core'

// Only the offline checks on a disposable GitHub runner opt out of sandboxing.
export function launchTestBrowser() {
  const disableSandbox =
    process.env['RUNNER_ENVIRONMENT'] === 'github-hosted' &&
    process.env['ENKET_DISABLE_CHROMIUM_SANDBOX'] === 'true'
  return chromium.launch({ chromiumSandbox: !disableSandbox })
}
