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
import { compareWindows } from '../../src/comparison/windows.ts'
import { rehearseFlat } from '../../src/components/flat.ts'
import { reference, request, testRegister } from './components.ts'
import { rehearseTimed } from '../../src/components/timed.ts'
import { rehearseExports } from '../../src/components/exports.ts'
import { exportExercise, exportRequest } from './exports.ts'
import { exercise, timedRequest } from './timed.ts'
import { heating, studies } from './windows.ts'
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
        solarBasis: { arrayPeakW: home.site.solarPeakW },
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
// Keep the original arithmetic check independent of the P7c adapter.
const components = rehearseFlat(
  { listing: selected[0].listing, raw: selected[0].raw, archiveDate: output.archiveDate },
  at,
  request,
  testRegister(pins.flat),
  () => reference,
)
assert.equal(components.mode, 'test')
assert.deepEqual(
  {
    supplyAUD: components.supply.amountAUD,
    importAUD: components.imports.amountAUD,
    subtotalExGST: components.subtotalExGST,
    subtotalWithAssumedGST: components.subtotalWithAssumedGST,
    totalAUD: components.totalAUD,
  },
  output.flatCheck,
)
assert.deepEqual(
  components.remainingHolds.map((b) => b.affects),
  ['exports', 'total'],
)
assert.equal(components.remainingHolds[1].path, '/electricityContract/fees')
// Run P7b against the actual captures, without manufacturing snapshot
// timestamps or review states for the older discovery archive.
const candidates = selected.map(({ offer, pin }) => ({ offer, capture: pin }))
const results = solarMaxClocks.map(({ charge, peakExport }) => {
  const result = compareWindows(
    { profile: home, at, date: charge.date, day: heating },
    candidates,
    studies,
  )
  const [flat, solar, ovo, zero] = result.rows
  assert.deepEqual(flat.windows, [])
  assert.deepEqual(
    solar.windows.map((w) => [w.timing.localStart.slice(11), w.timing.localEnd.slice(11)]),
    [charge.ifFixedAEST, peakExport.ifFixedAEST, charge.ifSiteLocal, peakExport.ifSiteLocal],
  )
  assert.deepEqual(
    solar.windows.map((w) => [w.hardware.wh, w.block.unusedWh, w.source.tail.unitPrice]),
    [
      [6900, 32000, '0.3197'],
      [9425, 20575, '0.05'],
      [6900, 32000, '0.3197'],
      [9425, 20575, '0.05'],
    ],
  )
  const [four] = ovo.windows
  assert.deepEqual(
    [four.hardware.wh, four.totalWh, four.fairUse, four.block],
    [9200, 24000, 'at', null],
  )
  const [buy, sale] = zero.windows
  assert.deepEqual(
    [buy.hardware.wh, buy.block, buy.source.basis],
    [6900, null, 'conflicting-periods'],
  )
  assert.equal(sale.source.first.inclusiveCentsPerKWh, '10')
  assert.equal(sale.block.unusedWh, 5575)
  assert.equal(sale.source.tail, null)
  for (const row of result.rows) {
    assert.equal(row.screen.status, 'needs-confirmation')
    assert.ok(row.windows.every((w) => w.action.permission === null))
  }
  return result
})
function checkTimed() {
  const { listing, raw, pin } = selected[1]
  const archive = { listing, raw, archiveDate: output.archiveDate }
  const windows = results[0].rows[1].windows.filter((w) => w.kind === 'charge')
  assert.deepEqual(
    windows.map((w) => w.status),
    ['conditional', 'conditional'],
  )
  const held = rehearseTimed(archive, at, timedRequest('LOCAL'), undefined, () => reference)
  assert.equal(held.imports.reason, 'clock-unresolved')
  assert.equal(held.imports.amountAUD, null)
  assert.equal(
    rehearseTimed(archive, at, timedRequest('LOCAL'), testRegister(pin), () => reference).imports
      .amountAUD,
    null,
  )
  const checks = windows.map(({ clock }) => {
    const { note, register } = exercise(pin, clock)
    const result = rehearseTimed(archive, at, timedRequest(clock), register, () => note)
    assert.equal(result.imports.status, 'checked', result.imports.reason)
    // One kWh overnight, one peak, one or two off-peak, the rest free.
    assert.equal(result.imports.amountAUD, clock === 'AEST' ? '1.3238' : '1.0041')
    assert.equal(result.imports.dailyWh, 50000)
    assert.equal(result.imports.days[0].unusedWh, clock === 'AEST' ? 49000 : 48000)
    assert.equal(result.totalAUD, null)
    assert.deepEqual(
      result.remainingHolds,
      held.originalHolds.filter((b) => b.affects !== 'imports'),
    )
    return result
  })
  return { windows, held, checks }
}

function checkExports() {
  const { listing, raw, pin } = selected[1]
  const archive = { listing, raw, archiveDate: output.archiveDate }
  const windows = results[0].rows[1].windows.filter((w) => w.kind === 'export')
  const held = rehearseExports(archive, at, exportRequest('LOCAL'), undefined, () => reference)
  assert.equal(held.exports.reason, 'unresolved-overlap')
  assert.equal(held.exports.amountAUD, null)
  assert.deepEqual(bands({ bands: held.bands }), solar.exports)
  const imports = exercise(pin, 'LOCAL')
  assert.equal(
    rehearseExports(archive, at, exportRequest('LOCAL'), imports.register, () => imports.note)
      .exports.amountAUD,
    null,
  )
  const checks = windows.map(({ clock, status }) => {
    assert.equal(status, 'conditional')
    const { note, register } = exportExercise(pin, clock)
    const run = (req) => rehearseExports(archive, at, req, register, () => note)
    const req = exportRequest(clock)
    const result = run(req)
    assert.equal(result.exports.status, 'checked', result.exports.reason)
    assert.equal(result.exports.amountAUD, clock === 'LOCAL' ? '0.35' : '0.25')
    assert.equal(result.totalAUD, null)
    assert.deepEqual(
      result.remainingHolds,
      held.originalHolds.filter((b) => b.affects !== 'exports'),
    )
    const sale = req.trace.readings.find((r) => r.exportWh)
    sale.solarToGrid = 0
    sale.batteryToGrid = sale.exportWh
    assert.equal(run(req).exports.reason, 'unconfirmed-battery-rights')
    sale.batteryToGrid = 0
    sale.unknownWh = sale.exportWh
    assert.equal(run(req).exports.reason, 'unknown-origin')
    // Tariff stress test only, beyond this household's physical capability.
    for (const [i, r] of req.trace.readings.entries()) {
      r.unknownWh = 0
      r.solarToGrid = r.exportWh = { 0: 1000, 36: 15000, 41: 15001, 42: 1000 }[i] ?? 0
    }
    const stress = run(req).exports
    assert.equal(stress.amountAUD, '4.60005')
    const { first, tail, outside } = stress.days[0]
    assert.deepEqual([first.wh, tail.wh, outside.wh], [30000, 1, 2000])
    return result
  })
  return { windows, held, checks }
}

if (process.argv.includes('--exports')) {
  const sales = checkExports()
  if (process.argv.includes('--json')) console.log(JSON.stringify(sales, null, 2))
  else {
    console.log('SolarMax · 26 December 2026 · 3 kWh direct solar · clock unresolved')
    console.log('Separate test assumptions only. No approved credit, battery rights or bill.')
    console.table(
      sales.checks.map(({ exports: sale }, i) => {
        const { localStart, localEnd } = sales.windows[i].timing
        const { first, outside } = sale.days[0]
        return {
          clock: sale.decision.clock,
          Adelaide: localStart.slice(11) + '–' + localEnd.slice(11),
          premiumWh: first.wh,
          outsideWh: outside.wh,
          creditExGST: sale.amountAUD,
        }
      }),
    )
  }
} else if (process.argv.includes('--timed')) {
  const timed = checkTimed()
  if (process.argv.includes('--json')) console.log(JSON.stringify(timed, null, 2))
  else {
    console.log('SolarMax · 26 December 2026 · 5 kWh of household imports · clock unresolved')
    console.log(
      'Separate test assumptions only. No approved import amount, battery action or bill.',
    )
    console.table(
      timed.checks.map(({ imports }, i) => {
        const { localStart, localEnd } = timed.windows[i].timing
        return {
          clock: imports.decision.clock,
          Adelaide: localStart.slice(11) + '–' + localEnd.slice(11),
          freeWh: imports.dailyWh - imports.days[0].unusedWh,
          importsExGST: imports.amountAUD,
          assumedGSTIncluded: imports.withAssumedGST,
        }
      }),
    )
  }
} else if (process.argv.includes('--components')) console.log(JSON.stringify(components, null, 2))
else if (!process.argv.includes('--windows')) console.log(JSON.stringify(output, null, 2))
else if (process.argv.includes('--json')) console.log(JSON.stringify(results, null, 2))
else {
  console.log('Independent hardware ceilings in Wh. No entitlement, dispatch permission or bill.')
  console.log(
    'Charging starts at reserve with 3.7 kW house imports. Exports start full with 500 W load.',
  )
  for (const { date, rows } of results) {
    console.log(date, '· Adelaide local hours · SolarMax clock unresolved')
    console.table(
      rows.flatMap((row, i) =>
        row.windows.map((w) => ({
          offer: selected[i].id,
          clock: w.clock,
          action: w.kind,
          hours: w.timing.localStart.slice(11) + '–' + w.timing.localEnd.slice(11),
          batteryWh: w.hardware.wh,
          siteWh: w.totalWh,
          status: w.status,
          firstBlockWh: w.block?.dailyWh ?? '—',
          evidence: w.fairUse ? w.fairUse + ' fair-use threshold' : w.source.basis,
        })),
      ),
    )
  }
}
