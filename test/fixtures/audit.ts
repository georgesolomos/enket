import assert from 'node:assert/strict'
import sample from '../../audit/sample.json' with { type: 'json' }

export function contract(example: string) {
  const row = sample.find((s) => s.example === example)
  assert.ok(row, 'Missing audit example ' + example)
  return structuredClone(row.electricityContract)
}
