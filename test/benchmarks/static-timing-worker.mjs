import { createStaticCatalogue } from '../../src/home/snapshot.ts'

const catalogue = createStaticCatalogue()
self.onmessage = async ({ data }) => {
  if (data.echo) return self.postMessage(data.echo)
  const { query, refresh, objects } = data
  const start = performance.now()
  if (objects) {
    // Receive the three strings before starting the clock. Include all checks on a fresh session.
    const local = createStaticCatalogue(async (path) => objects[path])
    await local.refresh(query.home.postcode)
    return self.postMessage(performance.now() - start)
  }
  if (refresh) await catalogue.refresh(query.home.postcode)
  const ready = performance.now()
  const value = catalogue.compare(query)
  self.postMessage({ value, load: ready - start, compare: performance.now() - ready })
}
