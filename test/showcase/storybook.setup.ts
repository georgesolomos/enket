import { execSync } from 'node:child_process'
import { test as setup } from '@playwright/test'

setup('Build the offline Storybook examples', () => {
  execSync('npm run build:storybook', { stdio: 'inherit' })
})
