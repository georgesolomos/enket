import { createStaticCatalogue } from './snapshot.ts'

const catalogue = createStaticCatalogue()
type Visit = {
  query: Parameters<typeof catalogue.compare>[0]
  choice?: Parameters<typeof catalogue.compare>[1]
  refresh: boolean
}
declare const self: {
  onmessage: (event: { data: { staticVisit: Visit } }) => Promise<void>
  postMessage: (response: ReturnType<typeof catalogue.compare> | { failed: true }) => void
}
self.onmessage = async ({ data }) => {
  try {
    const { query, choice, refresh } = data.staticVisit
    if (refresh) await catalogue.refresh(query.home.postcode, choice)
    self.postMessage(catalogue.compare(query, choice))
  } catch {
    // Never echo a profile, validation diagnostic or URL.
    self.postMessage({ failed: true })
  }
}
