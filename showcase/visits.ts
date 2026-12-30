import { request, type HomeRequest } from '../src/national/request.ts'
import { createStaticCatalogue } from '../src/national/snapshot.ts'
import type { Response } from '../src/national/worker.ts'
import {
  isSupplyFollowUp,
  type SupplyAnswer,
  type CoverageGap,
  type SupplyPrompt,
} from '../site/ui/supply.ts'

export type Problem = 'input' | 'download' | 'comparison' | 'clock'
export type Loaded = {
  response: Response
  result: NonNullable<Response['result']>
  offline: boolean
}
type Outcome = { problem: Problem } | { route: SupplyPrompt | CoverageGap } | Loaded
type Reader = Parameters<typeof createStaticCatalogue>[0]

// A null comparison may be a verified route, a clock warning, or a missing regional file.
function outcome(response: Response, offline: boolean): Outcome {
  const { route, result, freshness } = response
  if (freshness.clockBehind) return { problem: 'clock' }
  if (isSupplyFollowUp(route)) return { route }
  if (route.status === 'network-mismatch') return { route: { ...route, status: 'choose-network' } }
  if (result) return { response, result, offline }
  return { problem: offline ? 'download' : 'comparison' }
}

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
      return outcome(catalogue.compare(query, choice), offline)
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
