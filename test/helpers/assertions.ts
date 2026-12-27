import assert from 'node:assert/strict'

// Household results carry decimal strings. Validate before arithmetic so
// absent or blank prices cannot be coerced to zero.
export function decimalNumber(value: string | null | undefined) {
  assert.ok(typeof value === 'string', `Expected a decimal string, received ${value}`)
  assert.match(value, /^-?\d+(?:\.\d+)?$/)
  const n = Number(value)
  assert.ok(Number.isFinite(n), `Expected a finite amount, received ${value}`)
  assert.ok(n !== 0 || !/[1-9]/.test(value), `Amount too small to represent: ${value}`)
  return n
}

// Independently calculated seasonal examples use floating point, while
// the engine rounds its final decimal to 12 places. Keep exact checks for
// tariff fields, thresholds, integer Wh and amounts rounded to cents.
const tolerance = 1e-10
export function assertNear(actual: string | null | undefined, expected: number) {
  const value = decimalNumber(actual)
  assert.ok(Number.isFinite(expected), `Expected a finite reference value, received ${expected}`)
  // A very small non-zero charge can still change a tariff decision.
  if (expected === 0 || value === 0) {
    assert.equal(value, expected, `Expected ${expected}, received ${actual}`)
    return
  }
  assert.ok(
    Math.abs(value - expected) < tolerance,
    `Expected ${actual} to be within ${tolerance} of ${expected}`,
  )
}
