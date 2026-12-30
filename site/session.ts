import type { Reply, Response, Visit } from '../src/national/worker.ts'
import type { HomeRequest } from '../src/national/request.ts'
import {
  isSupplyFollowUp,
  type SupplyAnswer,
  type CoverageGap,
  type SupplyPrompt,
} from './ui/supply.ts'

export type Problem = Extract<Reply, { error: string }>['error'] | 'clock'
export type Loaded = {
  response: Response
  result: NonNullable<Response['result']>
  offline: boolean
}
export type Outcome = { problem: Problem } | { route: SupplyPrompt | CoverageGap } | Loaded

export function destination(response: Response, offline: boolean): Outcome {
  const { route, result, freshness } = response
  if (freshness.clockBehind) return { problem: 'clock' }
  if (isSupplyFollowUp(route)) return { route }
  if (route.status === 'network-mismatch') return { route: { ...route, status: 'choose-network' } }
  if (result) return { response, result, offline }
  return { problem: offline ? 'download' : 'comparison' }
}

type Port = {
  postMessage: (message: Visit) => void
  terminate: () => void
}
type Launch = (receive: (reply: Reply) => void, fail: () => void) => Port

/** The worker drops superseded replies. Release their callers here, including on navigation. */
export function createSession(launch: Launch) {
  let worker: Port | undefined
  let pending: { id: string; resolve: (reply?: Reply) => void } | undefined
  function cancel() {
    pending?.resolve()
    pending = undefined
  }
  function stop() {
    worker?.terminate()
    worker = undefined
    cancel()
  }
  function connect() {
    const port = launch(
      (reply) => {
        if (pending && reply?.id === pending.id) {
          pending.resolve(reply)
          pending = undefined
        }
      },
      () => {
        if (worker !== port) return
        if (pending) pending.resolve({ id: pending.id, error: 'comparison' })
        stop()
      },
    )
    return port
  }
  function send(staticVisit: Visit['staticVisit']) {
    cancel()
    return new Promise<Reply | undefined>((resolve) => {
      const id = crypto.randomUUID()
      pending = { id, resolve }
      worker ??= connect()
      worker.postMessage({ id, staticVisit })
    })
  }
  async function load(
    query: HomeRequest,
    choice?: SupplyAnswer,
    refresh = true,
  ): Promise<Outcome | undefined> {
    try {
      let reply = await send({ query, choice, refresh })
      const offline = reply && 'error' in reply && reply.error === 'download'
      if (offline) reply = await send({ query, choice, refresh: false })
      if (!reply) return
      if ('error' in reply) return { problem: offline ? 'download' : reply.error }
      return destination(reply.response, !!offline)
    } catch {
      stop()
      return { problem: 'comparison' }
    }
  }
  return { load, cancel, stop }
}
