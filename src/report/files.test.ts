import assert from 'node:assert/strict'
import { it } from 'node:test'
import { createLegacyStudy } from '../../test/fixtures/legacy-study.ts'
import { candidates } from '../../examples/comparison.ts'
import { exportReport, importReport } from './files.ts'
it('bounds private text and object width before per-field validation', () => {
  const { study, input } = createLegacyStudy()
  const text = 'x'.repeat(1024)
  const data = {
    ...study,
    cases: [
      { scenario: { ...input.scenario, provenance: text }, day: { ...input.day, label: text } },
    ],
  }
  const json = exportReport(data, candidates, input.at)
  assert.equal(importReport(json).input.cases[0]?.scenario.provenance, text)
  for (const field of ['label', 'provenance']) {
    const bad = json.replaceAll('"' + field + '":"' + text + '"', '"' + field + '":"' + text + 'y"')
    assert.throws(() => importReport(bad), /1024/)
  }
  const wide = Object.fromEntries(Array.from({ length: 4097 }, (_, i) => [i, 0]))
  assert.throws(
    () => importReport(JSON.stringify({ ...JSON.parse(json), wide })),
    /Collection too large/,
  )
  assert.throws(() => importReport(json.slice(0, -1)), SyntaxError)
})
