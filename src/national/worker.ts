import { z } from 'zod'
import { request } from './request.ts'
import { label } from './terms.ts'
import { createWorkerCatalogue } from './snapshot.ts'

const catalogue = createWorkerCatalogue()
const choice = z.union([label, z.strictObject({ distributor: label, confirmArea: label })])
const token = z.object({ id: z.uuidv4() })
const message = z.strictObject({
  id: token.shape.id.optional(),
  staticVisit: z.strictObject({
    query: request,
    choice: choice.optional(),
    refresh: z.boolean(),
  }),
})
export type Response = ReturnType<typeof catalogue.compare>
export type Visit = z.input<typeof message>
type Failure = 'input' | 'download' | 'comparison'
export type Reply = { id: string; response: Response } | { id: string; error: Failure }
declare const self: {
  onmessage: (event: { data: unknown }) => Promise<void>
  postMessage: (response: Response | Reply | { failed: true }) => void
}
let latest = 0
self.onmessage = async ({ data }) => {
  const visit = ++latest
  catalogue.cancel()
  const id = token.safeParse(data).data?.id
  let error: Failure = 'input'
  try {
    // Validate before a malformed visit can fetch or replace the retained pair.
    const { query, choice, refresh } = message.parse(data).staticVisit
    error = 'download'
    if (refresh) await catalogue.refresh(query.home.postcode, choice)
    if (visit !== latest) return
    error = 'comparison'
    await catalogue.prepare(query.home.postcode)
    if (visit !== latest) return
    const response = catalogue.compare(query, choice)
    self.postMessage(id ? { id, response } : response)
  } catch {
    // Never echo a profile, validation diagnostic or URL.
    if (visit === latest) self.postMessage(id ? { id, error } : { failed: true })
  }
}
