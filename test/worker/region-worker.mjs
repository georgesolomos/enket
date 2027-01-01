// This worker never imports the frozen pilot or scenario APIs.
import { createStaticCatalogue } from '../../src/home/snapshot.ts'
import { resolveRegion, openRegion } from '../../src/home/regions.ts'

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

async function fileChecks(steps) {
  let active
  const results = []
  for (const { manifest, raw, queries, choice } of steps) {
    let error = null
    try {
      active = await openRegion(manifest, raw)
    } catch (failure) {
      error = failure.name
    }
    results.push({ error, visits: queries.map((query) => active(query, choice)) })
  }
  return results
}

const catalogue = createStaticCatalogue()
self.onmessage = async ({ data }) => {
  if (data.staticVisit) {
    const { query, choice, refresh } = data.staticVisit
    try {
      if (refresh) await catalogue.refresh(query.home.postcode, choice)
      self.postMessage(catalogue.compare(query, choice))
    } catch {
      self.postMessage({ failed: true })
    }
    return
  }
  const { regional, visits, routing, refresh, adelaide, strategies } = data
  self.postMessage({
    refreshResults: await refreshChecks(refresh, routing),
    regionalResults: await regionalChecks(regional, visits, routing),
    strategyResults: await fileChecks(strategies),
    adelaideResults: await fileChecks(adelaide),
  })
}
