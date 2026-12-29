import { z } from 'zod'
import { request } from './request.ts'
import { label } from './terms.ts'
import { createStaticCatalogue } from './snapshot.ts'

const catalogue = createStaticCatalogue()
const choice = z.union([label, z.strictObject({ distributor: label, confirmArea: label })])
const message = z.strictObject({
  staticVisit: z.strictObject({
    query: request,
    choice: choice.optional(),
    refresh: z.boolean(),
  }),
})
declare const self: {
  onmessage: (event: { data: unknown }) => Promise<void>
  postMessage: (response: ReturnType<typeof catalogue.compare> | { failed: true }) => void
}
let latest = 0
self.onmessage = async ({ data }) => {
  const visit = ++latest
  catalogue.cancel()
  try {
    // Validate before a malformed visit can fetch or replace the retained pair.
    const { query, choice, refresh } = message.parse(data).staticVisit
    if (refresh) await catalogue.refresh(query.home.postcode, choice)
    if (visit === latest) self.postMessage(catalogue.compare(query, choice))
  } catch {
    // Never echo a profile, validation diagnostic or URL.
    if (visit === latest) self.postMessage({ failed: true })
  }
}
