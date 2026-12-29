import { regionalDay } from '../src/home/regional-day.ts'
// Parity harness only. Portable inputs arrive by message from the Node test.
import {
  resolveRegion,
  openRegion,
  compareHome,
  exportReport,
  importReport,
  replayReport,
  summaryCSV,
} from '../src/engine.ts'
import { surplusKWh } from '../src/home/surplus.ts'
import { solarSharerWindow } from '../src/home/solar-sharer.ts'
import { juneDiversion, junePair, middayCharging } from '../src/home/midday.ts'
import { compareWindows } from '../src/comparison/windows.ts'
import { settleDailyBlocks } from '../src/billing/blocks.ts'
import { compareBlockPolicies } from '../src/dispatch/blocks.ts'

function validationError(args) {
  try {
    compareHome(...args)
    return null
  } catch (error) {
    return error.name
  }
}

async function regionalChecks({ manifest, files }, visits, routing) {
  const rejected = []
  for (const [index, raw] of [
    [manifest, files.Ausgrid + ' '],
    [{ ...manifest, schema: 'unknown' }, files.Ausgrid],
  ]) {
    try {
      await openRegion(index, raw)
    } catch (error) {
      rejected.push(error.name)
    }
  }
  const loaded = new Map()
  for (const [name, raw] of Object.entries(files)) loaded.set(name, await openRegion(manifest, raw))
  return {
    rejected,
    split: resolveRegion(manifest, routing.postcode),
    visits: visits.map((visit) => {
      const choice = visit.home.postcode === routing.postcode ? routing.choice : undefined
      const route = resolveRegion(manifest, visit.home.postcode, choice)
      return JSON.stringify(loaded.get(route.distributor)(visit, choice))
    }),
  }
}

async function refreshChecks(steps, routing) {
  const results = []
  let active
  for (const { manifest, raw, query } of steps) {
    let error = null
    try {
      active = { manifest, compare: await openRegion(manifest, raw) }
    } catch (failure) {
      error = failure.name
    }
    results.push({
      error,
      split: resolveRegion(active.manifest, query.home.postcode),
      neighbour: resolveRegion(active.manifest, query.home.postcode, routing.neighbour),
      location: resolveRegion(active.manifest, routing.extra),
      result: active.compare(query, routing.choice),
    })
  }
  return results
}

self.onmessage = async ({
  data: {
    regional,
    refresh,
    routing,
    visits,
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
    refreshResults: await refreshChecks(refresh, routing),
    regionalResults: await regionalChecks(regional, visits, routing),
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
