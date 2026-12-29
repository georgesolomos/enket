import assert from 'node:assert/strict'
import { it } from 'node:test'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createTempDirectory } from '../../test/helpers/temp-directory.ts'
import { input } from '../../test/fixtures/catalogue.ts'
import { versions } from '../../test/fixtures/pilot.ts'
import { refresh } from './snapshot.ts'
import { reviewedSnapshots } from './candidate.ts'

it('replays a regional receipt after withdrawal and rejects invalid dates in an isolated archive', async (t) => {
  const cwd = createTempDirectory(t)
  const command = (args: string[], data?: unknown) =>
    spawnSync(process.execPath, [fileURLToPath(new URL('./cli.ts', import.meta.url)), ...args], {
      cwd,
      env: { ...process.env, ENKET_HOME: cwd },
      input: Buffer.isBuffer(data) ? data : (JSON.stringify(data) ?? ''),
      encoding: 'utf8',
    })
  const { selection, capture } = input(versions()[0])
  const collect = (plans: (typeof capture.listing)[]) =>
    refresh({
      root: cwd,
      endpoints: [capture.endpoint],
      now: () => new Date('2026-12-01T00:00:00Z'),
      delayMs: 0,
      reader: async (spec) =>
        spec.version === 3
          ? capture.raw
          : Buffer.from(
              JSON.stringify({
                data: { plans },
                meta: { totalPages: 1, totalRecords: plans.length },
              }),
            ),
    })
  await collect([capture.listing])
  const request = { scope: selection.scope, date: '2027-01-01' }
  const first = command(['regional'], request)
  assert.equal(first.status, 0, first.stderr)
  const { report, receipt } = JSON.parse(first.stdout)
  assert.equal(report.status, 'unreviewed')
  assert.equal(report.current.sha256, capture.sha256)
  const invalid = command(['regional'], { ...request, date: '2027-02-30' })
  assert.equal(invalid.status, 1)
  assert.equal(invalid.stdout, '')
  assert.match(invalid.stderr, /date/)
  const damaged = Buffer.from(JSON.stringify(request))
  damaged[damaged.indexOf('SA Power')] = 255
  const malformed = command(['regional'], damaged)
  assert.equal(malformed.status, 1)
  assert.match(malformed.stderr, /utf-8/i)
  await collect([])
  assert.equal(JSON.parse(command(['regional'], request).stdout).report.status, 'withdrawn')
  assert.deepEqual(JSON.parse(command(['receipt', receipt]).stdout), report)
})

it('builds and validates only the requested historical projection in a temporary workspace', (t) => {
  const cwd = createTempDirectory(t)
  const run = (...args: string[]) =>
    spawnSync(
      process.execPath,
      [fileURLToPath(new URL('./publish.ts', import.meta.url)), ...args],
      { cwd, encoding: 'utf8' },
    )
  const build = run('build', 'ausgrid')
  assert.equal(build.status, 0, build.stderr)
  assert.equal(JSON.parse(build.stdout), reviewedSnapshots.ausgrid)
  assert.equal(JSON.parse(run('validate', reviewedSnapshots.ausgrid).stdout).files.length, 1)
  const held = run('validate', 'private-marker')
  assert.equal(held.status, 1)
  assert.equal(held.stdout, '')
  assert.match(held.stderr, /Static release held/)
  assert.doesNotMatch(held.stderr, /private-marker/)
})
