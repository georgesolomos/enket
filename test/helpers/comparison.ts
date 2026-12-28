import assert from 'node:assert/strict'
import type { compareHome } from '../../src/engine.ts'

type Comparison = ReturnType<typeof compareHome>

function singleRow(result: Comparison) {
  const versions = Object.values(result.versions)
  assert.equal(versions.length, 1, `Expected one version, found ${versions.length}`)
  return versions[0]!
}

export function onlyDatedVersion(result: Comparison) {
  const row = singleRow(result)
  assert.ok('datedExamples' in row, 'Expected dated examples')
  return row
}

export function onlyChargingVersion(result: Comparison) {
  const row = onlyDatedVersion(result)
  assert.equal(row.exampleKind, 'charging')
  return row
}

export function seasonal(row: Comparison['versions'][string]) {
  assert.ok(!('datedExamples' in row) && !('status' in row), 'Expected a seasonal comparison')
  return row
}

export function onlyVersion(result: Comparison) {
  return seasonal(singleRow(result))
}

export function versionFor(result: Comparison, planId: string) {
  const matches = Object.values(result.versions).filter((row) => row.facts.planId === planId)
  assert.equal(matches.length, 1, `Expected one version for ${planId}, found ${matches.length}`)
  return seasonal(matches[0]!)
}
