// Optional integration check. Bundle only the pure engine and synthetic fixtures.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { candidates, input } from '../examples/comparison.ts'
import { study } from '../examples/scenarios.ts'
import { example, period } from '../examples/opportunities.ts'
import { normalise } from '../src/offer.ts'
import { exportReport, importReport, replayReport } from '../src/report/files.ts'
import { summaryCSV } from '../src/report/csv.ts'
import { compareWindows } from '../src/comparison/windows.ts'
import { fixture, input as windowInput } from './window-fixture.ts'
import { day } from '../examples/billing.ts'
import { flows, terms as blockTerms } from '../examples/blocks.ts'
import { settleDailyBlocks } from '../src/billing/blocks.ts'
import { cases as dispatchCases } from '../examples/block-dispatch.ts'
import { compareBlockPolicies } from '../src/dispatch/blocks.ts'

const blockCases = ['house-and-pv-first', 'battery-first', 'delayed'].map((order) => [
  day,
  blockTerms,
  flows(order),
])
const windowCases = [0, 1, 2].flatMap((index) => {
  const { candidate, study } = fixture(index)
  return ['2026-12-26', '2027-06-12'].map((date) => [
    { ...windowInput, date },
    [candidate],
    [study],
  ])
})
const roundingOffer = normalise({
  ...example,
  electricityContract: {
    ...example.electricityContract,
    tariffPeriod: [{ ...period, dailySupplyCharge: '0.005' }],
  },
})
// 500 Wh exported at 2 cents makes the half-cent net negative on the short day.
const dst = {
  at: study.at,
  profile: study.profile,
  policies: [study.policies[0]],
  cases: [
    ['2026-04-04T13:30:00Z', 25],
    ['2026-10-03T14:30:00Z', 23],
  ].map(([start, hours]) => {
    const solarWh = Array(hours).fill(0)
    if (hours === 23) solarWh[10] = 500
    return {
      scenario: {
        ...input.scenario,
        id: String(hours),
        start,
        loadWh: Array(hours).fill(0),
        solarWh,
        initialBatteryWh: study.profile.battery.usableWh,
      },
      day: input.day,
    }
  }),
}
const fixtures = [
  [study, candidates],
  [dst, [{ offer: roundingOffer, terms: candidates[1].terms }]],
]
const generatedAt = '2026-12-25T00:00:00Z'
const expected = fixtures.map(([set, offers]) => {
  const json = exportReport(set, offers, generatedAt)
  assert.deepEqual(importReport(json).comparison, replayReport(json, offers))
  return { json, csv: summaryCSV(json) }
})
const runs = importReport(expected[1].json).comparison.offers[0].policies[0].runs
assert.deepEqual(
  runs.map((r) => r.result.comparisonAUD),
  ['0.01', '-0.01'],
)
assert.deepEqual(
  runs.map((r) => r.result.evening.samples[0].at),
  ['2026-04-05T10:30:00.000Z', '2026-10-04T09:30:00.000Z'],
)

const worker = await build({
  write: false,
  bundle: true,
  platform: 'browser',
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import {exportReport,importReport,replayReport} from './src/report/files.ts'
    import {summaryCSV} from './src/report/csv.ts'
    import {compareWindows} from './src/comparison/windows.ts'
    import {settleDailyBlocks} from './src/billing/blocks.ts'
    import {compareBlockPolicies} from './src/dispatch/blocks.ts'
    self.onmessage=({data:{fixtures,generatedAt,windowCases,blockCases,dispatchCases}})=>self.postMessage({
      dispatch: dispatchCases.map(input=>JSON.stringify(compareBlockPolicies(input))),
      blocks: blockCases.map(args=>JSON.stringify(settleDailyBlocks(...args))),
      windows: windowCases.map(args=>JSON.stringify(compareWindows(...args))),
      results: fixtures.map(([set,offers])=>{
        const json=exportReport(set,offers,generatedAt)
        const replay=replayReport(json,offers)
        const snapshot=importReport(json)
        return {json,csv:summaryCSV(json), replay, snapshot:snapshot.comparison}
      })
    })
  `,
  },
})
const browser = await chromium.launch({
  chromiumSandbox: true,
})
try {
  const page = await browser.newPage()
  const { results, windows, blocks, dispatch } = await page.evaluate(
    ({ source, fixtures, generatedAt, windowCases, blockCases, dispatchCases }) =>
      new Promise((resolve, reject) => {
        const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
        const worker = new Worker(url)
        worker.onmessage = (e) => resolve(e.data)
        worker.onerror = (e) => reject(Error(e.message + ' at worker line ' + e.lineno))
        worker.postMessage({ fixtures, generatedAt, windowCases, blockCases, dispatchCases })
        setTimeout(() => reject(Error('Worker timed out')), 15000)
      }),
    {
      source: worker.outputFiles[0].text,
      fixtures,
      generatedAt,
      windowCases,
      blockCases,
      dispatchCases,
    },
  )
  assert.deepEqual(
    dispatch,
    dispatchCases.map((input) => JSON.stringify(compareBlockPolicies(input))),
  )
  assert.deepEqual(
    blocks,
    blockCases.map((args) => JSON.stringify(settleDailyBlocks(...args))),
  )
  assert.deepEqual(
    windows,
    windowCases.map((args) => JSON.stringify(compareWindows(...args))),
  )
  assert.equal(results.length, expected.length)
  for (const [i, { json, csv, replay, snapshot }] of results.entries()) {
    assert.equal(json, expected[i].json)
    assert.equal(csv, expected[i].csv)
    assert.deepEqual(snapshot, importReport(json).comparison)
    assert.deepEqual(replay, snapshot)
  }
  console.log(
    'Node and Chromium worker matched daily block dispatch and settlement, conditional windows, report replay, CSV, both Adelaide DST transitions and ±0.5 cent ties.',
  )
} finally {
  await browser.close()
}
