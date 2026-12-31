import assert from 'node:assert/strict'
import type { openRegion } from '../../src/national/compare.ts'

type Model = ReturnType<Awaited<ReturnType<typeof openRegion>>>['comparison']
type Result = Model['versions'][string]

function limitedAction(v: Result) {
  if (v.exclusions.length) return false
  if ('shift' in v) return !!v.shift.comparison
  if ('day' in v) return !!v.day?.unchangedAUD
  if ('summer' in v) {
    // A disputed sale can be inspected only with the required equipment.
    if (v.facts.kind === 'recurring' && v.facts.sale) return true
    return !!(v.summer?.purchasesAUD || v.winter?.purchasesAUD)
  }
  return false
}

export function measures(model: Model, denominator: number) {
  const values = Object.values(model.versions)
  const reviewed = values.filter((v) => !v.facts.failed)
  for (const v of values)
    if (v.facts.failed) {
      assert.equal(v.annualAUD.status, 'held')
      assert.equal(v.switching, 'inspect-only')
    }
  const annually = model.comparison.comparableKeys.map((k) => model.versions[k]!)
  const both = reviewed.filter(
    (v) =>
      'summer' in v &&
      v.summer?.netAUD.status === 'indicative' &&
      v.winter?.netAUD.status === 'indicative',
  )
  const limited = reviewed.filter((v) => !annually.includes(v) && limitedAction(v))
  const answered = new Set([...annually, ...limited, ...both])
  return {
    annual: annually.length,
    retailers: new Set(annually.map((v) => v.facts.endpoint)).size,
    seasons: both.length,
    partial: limited.length,
    missing: denominator - answered.size,
    access: reviewed.filter((v) => v.switching === 'check-eligibility').length,
    equipment: reviewed.filter((v) => v.exclusions.length).length,
  }
}
