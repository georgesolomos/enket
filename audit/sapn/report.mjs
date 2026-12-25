// Offline replay. Requires the ignored P1a discovery archive. No retailer prose
// or household information beyond the fixed example enters the saved matrix.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalogue, root } from '../discovery/catalogue.mjs'
import { page } from '../../src/ingest/source.ts'
import { normalise } from '../../src/offer.ts'
import { exportReport, importReport } from '../../src/report/files.ts'
import {
  at,
  pins,
  home,
  verifyCapture,
  checkFlat,
  physicalCeilings,
  clockAlternatives,
} from './pilot.ts'
import { study } from '../../examples/scenarios.ts'

const offers = catalogue().offers
const selected = Object.entries(pins).map(([id, pin]) => {
  const matches = offers.filter((p) => p.endpoint === pin.endpoint && p.planId === pin.planId)
  assert.equal(matches.length, 1, id)
  const listing = {
    ...page.shape.data.shape.plans.element.parse(matches[0]),
    endpoint: pin.endpoint,
  }
  const raw = readFileSync(
    root + '/' + pin.endpoint + '-' + encodeURIComponent(pin.planId) + '.json',
  )
  const data = verifyCapture(id, listing, raw)
  return { id, pin, listing, raw, offer: normalise(data) }
})
const input = {
  at,
  profile: home,
  policies: [study.policies[0]],
  cases: [
    {
      scenario: {
        ...study.cases[0].scenario,
        start: '2026-12-25T13:30:00Z',
      },
    },
  ],
}
const { comparison } = importReport(
  exportReport(
    input,
    selected.map(({ offer }) => ({ offer })),
    at,
  ),
)

function bands(pricing) {
  return pricing.bands.map(({ path, startDate, endDate, period, windows, rates }) => {
    const times = windows?.map(({ days, startTime, endTime }) => {
      assert.equal(new Set(days).size, 7)
      return [startTime, endTime]
    })
    return {
      path,
      startDate,
      endDate,
      period,
      times: times ?? null,
      rates: rates.map(({ unitPrice, measureUnit, volume }) => ({
        unitPrice,
        measureUnit,
        volume,
      })),
    }
  })
}

const rows = selected.map(({ id, pin, offer }, index) => {
  const { evidence: e, screen, assumptions, policies } = comparison.offers[index]
  const result = policies[0].runs[0].result
  assert.equal(assumptions, null)
  assert.deepEqual(result, { status: 'needs-confirmation', code: 'missing-terms' })
  assert.equal(e.planId, pin.planId)
  assert.equal(e.lastUpdated, pin.lastUpdated)
  const c = offer.detail.electricityContract
  assert.equal(c.tariffPeriod.length, 1)
  assert.ok(!c.controlledLoad?.length)
  assert.equal(c.tariffPeriod[0].timeZone, undefined)
  assert.ok(!offer.detail.meteringCharges)
  const imports = bands(e.imports)
  const exports = bands(e.exports)
  const expiredFiT = exports
    .filter(
      (b) => /^\d{4}-\d{2}-\d{2}$/.test(b.endDate) && b.endDate < e.effectiveFrom.slice(0, 10),
    )
    .map((b) => b.path)
  assert.equal(expiredFiT.length, id === 'free4' ? 2 : 0)
  return {
    id,
    ...pin,
    effectiveFrom: e.effectiveFrom,
    effectiveTo: e.effectiveTo,
    meterTypes: c.meterTypes,
    planScreen: screen.plan.status,
    outstandingChecks: [
      ...new Set(screen.plan.reasons.filter((r) => r.status !== 'eligible').map((r) => r.code)),
    ],
    clock: e.clock,
    fixed: e.fixed,
    dailySupplyAUD: e.supply[0].dailyAUD,
    feeTypes: c.fees.map((f) => f.type),
    controlledLoadBlocks: c.controlledLoad?.length ?? 0,
    greenPowerOptions: c.greenPowerCharges?.length ?? 0,
    imports,
    exports,
    expiredFiT,
    vpp: e.vpp,
    unverifiedTerms: e.unverifiedTerms,
    holds: [...new Set(e.holds.map((b) => b.affects))],
    comparisonStatus: result.status,
  }
})
const [flat, solar, ovo, zero] = rows
assert.equal(solar.clock, 'AEST')
assert.equal(solar.imports[3].rates[0].volume, 50)
assert.equal(solar.exports[0].rates[0].volume, 30)
assert.equal(ovo.imports[3].rates[0].volume, null)
assert.equal(zero.vpp.basis, 'manual')
assert.equal(zero.unverifiedTerms.find((t) => t.kind === 'inclusive-export').dailyKWh, '15')
assert.equal(flat.planScreen, 'eligible')
// These EME import bands use :59 endings. Verify that the proposed
// inclusive interpretation partitions each of the seven identical days.
const minute = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
for (const row of [solar, ovo, zero]) {
  const windows = row.imports.flatMap((b) => b.times).sort(([a], [b]) => a.localeCompare(b))
  let next = 0
  for (const [start, end] of windows) {
    assert.equal(minute(start), next)
    next = minute(end) + 1
  }
  assert.equal(next, 1440)
}
assert.deepEqual(solar.imports[3].times, [['11:00', '13:59']])
assert.deepEqual(solar.exports[0].times, [['18:00', '20:59']])
assert.deepEqual(solar.exports[1].times, solar.exports[0].times)
assert.deepEqual(ovo.imports[3].times, [['11:00', '14:59']])
assert.deepEqual(zero.imports[1].times, [['12:00', '14:59']])
const solarMaxClocks = ['2026-12-26', '2027-06-12'].map((date) => ({
  charge: clockAlternatives(date, '11:00', '14:00'),
  peakExport: clockAlternatives(date, '18:00', '21:00'),
}))
const output = {
  archiveDate: '2026-12-24',
  at,
  postcode: home.site.postcode,
  distributor: home.site.distributor,
  coverage: {
    displayedOffers: rows.length,
    zeroWindows: rows.filter((r) =>
      r.imports.some((b) => b.times && b.rates[0].unitPrice === '0.00'),
    ).length,
    timedExports: rows.filter((r) => r.exports.some((b) => b.times)).length,
    completeBills: comparison.offers.filter(
      (r) => r.policies[0].runs[0].result.status === 'modelled',
    ).length,
  },
  rows,
  solarMaxClocks,
  hardwareOnly: [physicalCeilings(180), physicalCeilings(240)],
  flatCheck: checkFlat(selected[0].listing, selected[0].raw),
}
console.log(JSON.stringify(output, null, 2))
