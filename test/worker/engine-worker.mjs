import { bill } from '../../src/billing/bill.ts'
import { compileSchedule } from '../../src/billing/schedule.ts'
import { regionalDay } from '../../src/home/regional-day.ts'
// Parity harness only. Portable inputs arrive by message from the Node test.
import {
  compareHome,
  exportReport,
  importReport,
  replayReport,
  summaryCSV,
} from '../../src/engine.ts'
import { surplusKWh } from '../../src/home/surplus.ts'
import { solarSharerWindow } from '../../src/home/solar-sharer.ts'
import { juneDiversion, junePair, middayCharging } from '../../src/home/midday.ts'
import { compareWindows } from '../../src/comparison/windows.ts'
import { settleDailyBlocks } from '../../src/billing/blocks.ts'
import { compareBlockPolicies } from '../../src/dispatch/blocks.ts'

function validationError(args) {
  try {
    compareHome(...args)
    return null
  } catch (error) {
    return error.name
  }
}

self.onmessage = async ({
  data: {
    contractDays,
    fixtures,
    regionalDays,
    generatedAt,
    windowCases,
    blockCases,
    dispatchCases,
    homeCases,
    invalidCases,
    middayCases,
    pairCases,
    solarSharerCases,
    diversionCases,
    surplusCases,
  },
}) =>
  self.postMessage({
    components: contractDays.map(
      ({ offer, range, terms, trace }) =>
        bill(compileSchedule(offer, range, terms), trace).importAUD,
    ),
    timers: regionalDays.map((args) => regionalDay(...args)),
    diversions: diversionCases.map((args) => juneDiversion(...args)),
    surplus: surplusCases.map((args) => surplusKWh(...args)),
    solarSharer: solarSharerCases.map((args) => solarSharerWindow(...args)),
    pairs: pairCases.map((args) => JSON.stringify(junePair(...args))),
    midday: middayCases.map((args) => JSON.stringify(middayCharging(...args))),
    invalidReleaseErrors: invalidCases.map(validationError),
    homes: homeCases.map((args) => JSON.stringify(compareHome(...args))),
    dispatch: dispatchCases.map((input) => JSON.stringify(compareBlockPolicies(input))),
    blocks: blockCases.map((args) => JSON.stringify(settleDailyBlocks(...args))),
    windows: windowCases.map((args) => JSON.stringify(compareWindows(...args))),
    results: fixtures.map(([set, offers]) => {
      const json = exportReport(set, offers, generatedAt)
      const replay = replayReport(json, offers)
      const snapshot = importReport(json)
      return { json, csv: summaryCSV(json), replay, snapshot: snapshot.comparison }
    }),
  })
