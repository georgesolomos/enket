import { decimalNumber } from '../../test/helpers/assertions.ts'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { emptyTrace } from '../../test/fixtures/readings.ts'
import { day } from '../../examples/billing.ts'
import { terms, flows } from '../../examples/blocks.ts'
import { settleDailyBlocks } from './blocks.ts'

describe('Daily block settlement', () => {
  it('chronology changes the battery share even when the meter and the amount are identical', () => {
    const a = settleDailyBlocks(day, terms, flows('house-and-pv-first'))
    const b = settleDailyBlocks(day, terms, flows('battery-first'))
    for (const result of [a, b]) {
      assert.equal(result.importAUD, '0.3197')
      assert.equal(result.exportCreditAUD, '0.48')
      assert.equal(result.netEnergyAUD, '-0.16')
      const { imports, exports } = result.days[0]!
      assert.equal(imports.first!.wh, 5000)
      assert.equal(imports.tail!.wh, 1000)
      assert.equal(exports.first!.wh, 3000)
      assert.equal(exports.tail!.wh, 600)
      assert.equal(exports.first!.amountAUD, '0.45')
      assert.equal(exports.tail!.amountAUD, '0.03')
      assert.deepEqual(JSON.parse(JSON.stringify(result)), result)
    }
    assert.deepEqual(a.days[0]!.imports.first!.batteryWh, { min: 3000, max: 3000 })
    assert.deepEqual(b.days[0]!.imports.first!.batteryWh, { min: 4000, max: 4000 })
    assert.deepEqual(a.days[0]!.exports.first!.batteryWh, { min: 1800, max: 1800 })
    assert.deepEqual(b.days[0]!.exports.first!.batteryWh, { min: 2400, max: 2400 })
  })

  it('delaying one charge and sale outside their windows reverses the net energy amount', () => {
    const result = settleDailyBlocks(day, terms, flows('delayed'))
    assert.equal(result.importAUD, '0.6394')
    assert.equal(result.exportCreditAUD, '0.42')
    assert.equal(result.netEnergyAUD, '0.22')
    const { imports, exports } = result.days[0]!
    assert.equal(imports.unusedWh, 1000)
    assert.equal(exports.unusedWh, 600)
    assert.equal(imports.outside!.wh, 2000)
    assert.equal(exports.outside!.wh, 1200)
  })

  it('exact equality exhausts the block and a further Wh takes only the tail rate', () => {
    const trace = emptyTrace()
    trace.readings[22]!.gridToLoad = 5000
    trace.readings[36]!.solarToGrid = 3000
    const first = settleDailyBlocks(day, terms, trace).days[0]!
    for (const side of [first.imports, first.exports]) {
      assert.equal(side.unusedWh, 0)
      assert.equal(side.tail!.wh, 0)
    }
    trace.readings[23]!.gridToBattery = 1
    trace.readings[37]!.batteryToGrid = 1
    const result = settleDailyBlocks(day, terms, trace)
    const { imports, exports } = result.days[0]!
    assert.equal(imports.exhaustedIn, trace.readings[22]!.start)
    assert.equal(exports.exhaustedIn, trace.readings[36]!.start)
    assert.equal(imports.tail!.wh, 1)
    assert.equal(exports.tail!.wh, 1)
    assert.equal(result.importAUD, '0.0003197')
    assert.equal(result.exportCreditAUD, '0.45005')
  })

  it('a mixed reading gives tight complementary bounds while the monetary amounts are exact', () => {
    const trace = emptyTrace()
    trace.readings[22]!.gridToBattery = 4000
    trace.readings[36]!.solarToGrid = 2000
    Object.assign(trace.readings[23]!, { gridToLoad: 700, gridToBattery: 900 })
    Object.assign(trace.readings[37]!, { solarToGrid: 700, batteryToGrid: 900 })
    const result = settleDailyBlocks(day, terms, trace)
    const { imports, exports } = result.days[0]!
    assert.deepEqual(imports.first!.batteryWh, { min: 4300, max: 4900 })
    assert.deepEqual(imports.first!.existingWh, { min: 100, max: 700 })
    assert.deepEqual(exports.first!.batteryWh, { min: 300, max: 900 })
    assert.deepEqual(exports.first!.existingWh, { min: 2100, max: 2700 })
    for (const side of [imports, exports]) {
      const { first, tail } = side
      assert.deepEqual(tail!.batteryWh, { min: 0, max: 600 })
      assert.equal(first!.batteryWh.min + tail!.batteryWh.max, side.batteryWh)
      assert.equal(first!.batteryWh.max + tail!.batteryWh.min, side.batteryWh)
      assert.equal(first!.existingWh.max + tail!.existingWh.min, side.existingWh)
    }
    assert.equal(result.importAUD, '0.19182')
    assert.equal(result.exportCreditAUD, '0.48')
  })

  it('disjoint windows share one cap and a coincident base FiT is never stacked', () => {
    const contract = structuredClone(terms)
    contract.exports = {
      windows: [
        { startMinute: 960, endMinute: 1020 },
        { startMinute: 1080, endMinute: 1260 },
      ],
      dailyWh: 15000,
      firstAUDPerKWh: '0.10',
      tailAUDPerKWh: '0.02',
      outsideAUDPerKWh: '0.02',
    }
    const trace = emptyTrace()
    trace.readings[32]!.solarToGrid = 8000
    trace.readings[34]!.solarToGrid = 2000
    trace.readings[36]!.batteryToGrid = 10000
    const result = settleDailyBlocks(day, contract, trace)
    const ledger = result.days[0]!.exports
    assert.equal(ledger.first!.batteryWh.max, 7000)
    assert.equal(ledger.first!.amountAUD, '1.5')
    assert.equal(ledger.tail!.amountAUD, '0.06')
    assert.equal(ledger.outside!.amountAUD, '0.04')
    assert.equal(result.exportCreditAUD, '1.6')
    assert.equal(result.netEnergyAUD, '-1.60')
  })

  it('a single window crossing holds only the affected direction and day', () => {
    const contract = structuredClone(terms)
    contract.imports.windows[0]!.startMinute = 675
    const trace = emptyTrace(day.start, 96)
    trace.readings[22]!.gridToLoad = 1000
    trace.readings[36]!.solarToGrid = 800
    trace.readings[48 + 23]!.gridToLoad = 5100
    const result = settleDailyBlocks({ ...day, end: '2026-01-13T13:30:00Z' }, contract, trace)
    const [first, second] = result.days
    assert.equal(first!.imports.status, 'held')
    assert.equal(first!.imports.totalWh, 1000)
    assert.equal(first!.imports.first, null)
    assert.equal(first!.imports.crossing, trace.readings[22]!.start)
    assert.equal(second!.imports.amountAUD, '0.03197')
    assert.equal(result.importAUD, null)
    assert.equal(result.exportCreditAUD, '0.12')
    assert.equal(result.netEnergyAUD, null)
  })

  it('fixed AEST and Adelaide reset at different real instants across the same two civil dates', () => {
    const start = '2026-12-25T13:30:00Z'
    const contract = structuredClone(terms)
    contract.imports.windows = [{ startMinute: 0, endMinute: 1440 }]
    contract.exports.windows = [{ startMinute: 0, endMinute: 1440 }]
    const all = emptyTrace(start, 194, 15)
    // House and PV consume both blocks before either midnight. The
    // following charge and sale are on different days only in Adelaide.
    all.readings[94]!.gridToLoad = 5000
    all.readings[95]!.solarToGrid = 3000
    all.readings[96]!.gridToBattery = 2000
    all.readings[97]!.batteryToGrid = 1000
    for (const clock of ['LOCAL', 'AEST'] as const) {
      const i = clock === 'LOCAL' ? 0 : 2
      const range = {
        ...day,
        start: all.readings[i]!.start,
        end: new Date(Date.parse(all.readings[i]!.start) + 48 * 3600000).toISOString(),
      }
      const result = settleDailyBlocks(
        range,
        { ...contract, clock },
        { intervalMinutes: 15, readings: all.readings.slice(i, i + 192) },
      )
      assert.deepEqual(
        result.days.map((d) => d.date),
        ['2026-12-26', '2026-12-27'],
      )
      assert.equal(result.importAUD, i ? '0.6394' : '0')
      assert.equal(result.exportCreditAUD, i ? '0.5' : '0.6')
      assert.equal(result.days[1]!.imports.unusedWh, i ? 5000 : 3000)
      assert.equal(result.days[1]!.exports.unusedWh, i ? 3000 : 2000)
    }
  })

  it('repeated Adelaide hour shares one allowance, skipped hour never receives a reading', () => {
    const contract = structuredClone(terms)
    contract.imports.windows = [{ startMinute: 120, endMinute: 180 }]
    for (const [start, end, hours, first, tail] of [
      ['2026-04-04T13:30:00Z', '2026-04-05T14:30:00Z', 25, 5000, 1000],
      ['2026-10-03T14:30:00Z', '2026-10-04T13:30:00Z', 23, 0, 0],
    ] as const) {
      const trace = emptyTrace(start, hours, 60)
      trace.readings[2]!.gridToLoad = 3000
      trace.readings[3]!.gridToBattery = 3000
      const [d] = settleDailyBlocks({ ...day, start, end }, contract, trace).days
      assert.equal(d!.minutes, hours * 60)
      assert.equal(d!.imports.first!.wh, first)
      assert.equal(d!.imports.tail!.wh, tail)
      assert.equal(d!.imports.outside!.wh, 6000 - first - tail)
    }
  })

  it('missing, repeated, out-of-order and opposing intervals cannot be silently netted or filled', () => {
    const short = emptyTrace()
    short.readings.splice(8, 1)
    assert.throws(() => settleDailyBlocks(day, terms, short), /entire range/)
    for (const i of [6, 8]) {
      const t = emptyTrace()
      t.readings[7]!.start = t.readings[i]!.start
      assert.throws(() => settleDailyBlocks(day, terms, t), /consecutive UTC/)
    }
    const t = flows('battery-first')
    t.readings[22]!.solarToGrid = 1
    assert.throws(() => settleDailyBlocks(day, terms, t), /Opposing/)
    t.readings[22]!.solarToGrid = 0
    for (const wh of [NaN, -1, 1.1, Number.MAX_SAFE_INTEGER + 1]) {
      t.readings[22]!.gridToLoad = wh
      assert.throws(() => settleDailyBlocks(day, terms, t))
    }
    t.readings[22]!.gridToLoad = Number.MAX_SAFE_INTEGER
    assert.throws(() => settleDailyBlocks(day, terms, t), /safe whole Wh/)
  })

  it('partial contract days and intervals spanning a midnight require a better trace', () => {
    const start = '2026-01-11T14:00:00Z'
    assert.throws(
      () => settleDailyBlocks({ ...day, start }, terms, emptyTrace(start, 47)),
      /complete contract days/,
    )
    const two = { ...day, end: '2026-01-13T13:30:00Z' }
    assert.throws(() => settleDailyBlocks(two, terms, emptyTrace(day.start, 3, 960)), /midnight/)
  })

  it('reject overlapping windows, policy thresholds, unknown volumes and extra credits', () => {
    for (const change of [
      { dailyWh: null },
      { dailyWh: -1 },
      { dailyWh: 0.5 },
      { tailAUDPerKWh: null },
      { basis: 'fair-use' },
      { bonusAUDPerKWh: '0.02' },
      { firstAUDPerKWh: '0.0000000000000000001' },
      { windows: [{ startMinute: 600, endMinute: 600 }] },
      { windows: [...terms.imports.windows, { startMinute: 659, endMinute: 661 }] },
    ]) {
      const contract = structuredClone(terms)
      Object.assign(contract.imports, change)
      assert.throws(() => settleDailyBlocks(day, contract, emptyTrace()))
    }
  })

  it('zero volume means all in-window energy takes the tail, with signed rates and exact rounding', () => {
    const trace = emptyTrace()
    trace.readings[22]!.gridToLoad = 1000
    const contract = structuredClone(terms)
    contract.imports.dailyWh = 0
    for (const [price, net] of [
      ['-0.005', '-0.01'],
      ['0.005', '0.01'],
      ['0.004999999999999999', '0.00'],
    ] as const) {
      contract.imports.tailAUDPerKWh = price
      const result = settleDailyBlocks(day, contract, trace)
      assert.equal(result.days[0]!.imports.tail!.wh, 1000)
      assert.equal(result.netEnergyAUD, net)
    }
  })

  it('two sub-cent days are rounded once after subtracting all credits', () => {
    const trace = emptyTrace(day.start, 96)
    for (const i of [0, 48]) {
      trace.readings[i]!.gridToLoad = 10
      trace.readings[i + 1]!.solarToGrid = 1
    }
    const result = settleDailyBlocks({ ...day, end: '2026-01-13T13:30:00Z' }, terms, trace)
    assert.equal(result.importAUD, '0.006394')
    assert.equal(result.exportCreditAUD, '0.0001')
    assert.equal(result.netEnergyAUD, '0.01')
  })

  it('enumerating Wh in either order independently reconciles attribution bounds, energy and money', () => {
    // Small integers allow a literal per-Wh accounting check. The oracle
    // sums integer micro-AUD per Wh instead of multiplying tier totals.
    const trace = emptyTrace()
    for (let i = 0; i < 48; i++) {
      const r = trace.readings[i]!
      if (i % 2 === 0) {
        r.gridToLoad = (i * 7) % 11
        r.gridToBattery = (i * 5) % 13
      } else {
        r.solarToGrid = (i * 3) % 7
        r.batteryToGrid = (i * 9) % 11
      }
    }
    for (let limit = 0; limit <= 64; limit++) {
      const contract = structuredClone(terms)
      contract.imports.dailyWh = limit
      contract.exports.dailyWh = limit
      contract.imports.tailAUDPerKWh = '0.30'
      contract.imports.outsideAUDPerKWh = '0.40'
      contract.exports.outsideAUDPerKWh = '0.02'
      const result = settleDailyBlocks(day, contract, trace)
      for (const side of ['imports', 'exports'] as const) {
        const buying = side === 'imports'
        const ledger = result.days[0]![side]
        const rates = buying
          ? { first: 0, tail: 300, outside: 400 }
          : { first: 150, tail: 50, outside: 20 }
        for (const batteryFirst of [true, false]) {
          let used = 0
          let micro = 0
          const counts = { first: 0, tail: 0, outside: 0 }
          for (const [i, r] of trace.readings.entries()) {
            const inWindow = buying ? i >= 22 && i < 28 : i >= 36 && i < 42
            for (const battery of [batteryFirst, !batteryFirst]) {
              const other = buying ? r.gridToLoad : r.solarToGrid
              const n = battery ? (buying ? r.gridToBattery : r.batteryToGrid) : other
              for (let j = 0; j < n; j++) {
                const band = !inWindow ? 'outside' : used++ < limit ? 'first' : 'tail'
                if (battery) counts[band]++
                micro += rates[band]
              }
            }
          }
          assert.equal(decimalNumber(ledger.amountAUD), micro / 1000000)
          assert.equal(ledger.first!.batteryWh[batteryFirst ? 'max' : 'min'], counts.first)
          assert.equal(ledger.tail!.batteryWh[batteryFirst ? 'min' : 'max'], counts.tail)
          assert.equal(ledger.outside!.batteryWh.min, counts.outside)
          assert.equal(ledger.totalWh, ledger.first!.wh + ledger.tail!.wh + ledger.outside!.wh)
          assert.equal(ledger.batteryWh, counts.first + counts.tail + counts.outside)
          assert.equal(ledger.unusedWh! + ledger.first!.wh, limit)
        }
      }
    }
  })
})
