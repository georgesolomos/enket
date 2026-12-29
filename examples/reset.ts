import type { Projection } from '../src/national/regions.ts'
import type { Strategy } from '../src/national/terms.ts'
// Invented household schedules. Keep these separate from the operator and real coverage.
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const sha = (text: string) => createHash('sha256').update(text).digest('hex')
const distributor = 'Example network'
const postcode = '6100'
const endpoint = 'example'
const first = '2026-12-29T00:00:00Z'
const reset = '2027-01-04T00:00:00Z'

function schedule(planId: string, midday: string, evening: string, observedAt = first): Strategy {
  const sha256 = sha([planId, '1.00', midday, evening, '0.30'].join('/'))
  const scope = { distributor, endpoint, planId, postcode }
  return {
    ...scope,
    sha256,
    key: sha(JSON.stringify([scope, sha256])),
    name: planId,
    lastUpdated: null,
    offerType: 'manual',
    effectiveFrom: observedAt,
    effectiveTo: null,
    observedAt,
    reviewedAt: observedAt,
    expiresAt: '2027-02-01T00:00:00Z',
    failed: false,
    checks: ['confirm-meter'],
    enrolment: 'conditional',
    vpp: 'not-indicated',
    retailerControl: 'not-indicated',
    requires: [],
    controlledLoad: false,
    kind: 'strategy',
    clock: 'LOCAL',
    timing: midday === evening ? 'no-time-discount' : 'time-of-use',
    rates: {
      dailyAUD: '1.00',
      middayAUDPerKWh: midday,
      eveningAUDPerKWh: evening,
      nightAUDPerKWh: '0.30',
    },
  }
}
function input(
  generatedAt: string,
  reviewAfter: string,
  termsSha256: string,
  rows: Strategy[],
  notices: Projection['notices'],
) {
  const sites: Projection['sites'] = [{ postcode, zone: 'Australia/Perth', solarYield: null }]
  return {
    generatedAt,
    reviewAfter,
    attribution: ['Invented schedules for a private price reset rehearsal.'],
    locations: [{ postcode, networks: [distributor] }],
    networks: [{ projection: { distributor, sites, rows, notices }, termsSha256 }],
  }
}
const flat = schedule('Flat', '0.30', '0.30')
const timed = schedule('Timed', '0.10', '0.50')
const retired = schedule('Retiring', '0.35', '0.55')
export const before = input(
  first,
  '2027-01-05T00:00:00Z',
  '6be7ba8ac4c5b0aafead9ca2dc5f2a451ad315111480b5e0380acf813a6fba7d',
  [flat, timed, retired],
  [],
)
export const after = input(
  reset,
  '2027-01-11T00:00:00Z',
  '19e2f746ba1c7fc12642ac5c7a8b7ea5138e629b89bcb3b286501959cf7a8393',
  [{ ...flat, observedAt: reset, reviewedAt: reset }, schedule('Timed', '0.40', '0.50', reset)],
  [
    { postcode, key: timed.key, reason: 'replaced' },
    { postcode, key: retired.key, reason: 'withdrawn' },
  ],
)
if (import.meta.main) {
  const dir = '.enket/editions'
  mkdirSync(dir, { recursive: true })
  for (const [name, value] of Object.entries({ before, after }))
    writeFileSync(join(dir, name + '.json'), JSON.stringify(value, null, 2) + '\n', {
      flag: 'wx',
      mode: 0o600,
    })
}
