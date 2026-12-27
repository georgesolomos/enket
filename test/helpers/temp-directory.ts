import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { TestContext } from 'node:test'

export function createTempDirectory(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'enket-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}
