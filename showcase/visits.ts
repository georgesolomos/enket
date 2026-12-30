import { request, type HomeRequest } from '../src/national/request.ts'
import { createStaticCatalogue } from '../src/national/snapshot.ts'
import { destination, type Outcome } from '../site/session.ts'
import type { SupplyAnswer } from '../site/ui/supply.ts'
export type { Problem, Loaded } from '../site/session.ts'

type Reader = Parameters<typeof createStaticCatalogue>[0]

/** Keep one verified session per story. A superseded visit has no destination. */
export function createVisits(read: NonNullable<Reader>) {
  const catalogue = createStaticCatalogue(read)
  let latest = 0
  let installed = false

  function cancel() {
    latest++
    catalogue.cancel()
  }

  async function load(query: HomeRequest, choice?: SupplyAnswer): Promise<Outcome | undefined> {
    cancel()
    const id = latest
    if (!request.safeParse(query).success) return { problem: 'input' }
    let offline = false
    try {
      await catalogue.refresh(query.home.postcode, choice)
      installed = true
    } catch {
      offline = true
    }
    if (id !== latest) return
    if (!installed) return { problem: 'download' }
    // Ask again about this home. Only the catalogue can decide if its file still fits.
    try {
      return destination(catalogue.compare(query, choice), offline)
    } catch {
      return { problem: 'comparison' }
    }
  }
  // An edit takes precedence over a pending retry, just as it does in the worker.
  function compare(query: HomeRequest) {
    cancel()
    return catalogue.compare(query)
  }
  return { load, cancel, compare }
}
