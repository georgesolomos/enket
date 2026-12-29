import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { instant, price } from '../home/catalogue.ts'
import { activeAt } from './authority.ts'
import {
  creditTarget,
  observe,
  sameScope,
  type Capture,
  type CreditCorrection,
  type Scope,
} from './credits.ts'
import { atomic, canonical, exclusive, put, read } from './store.ts'
import { regionalFinding, regionalPin } from './regional.ts'
import { page } from './source.ts'

const digest = z.string().regex(/^[a-f0-9]{64}$/)
const text = z.string().trim().min(1).max(4000)
export const decisionScope = z.strictObject({
  endpoint: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  planId: z.string().regex(/^[A-Z0-9]+@(EME|VEC)$/),
  lastUpdated: instant,
  postcode: z.string().regex(/^\d{4}$/),
  distributor: text,
})
const citation = z.strictObject({
  source: z.url({ protocol: /^https$/ }),
  sha256: digest,
  locator: text,
  quote: text,
})
const identity = { id: text, at: instant, actor: text, reason: text }
const review = {
  ...identity,
  scope: decisionScope,
  sha256: digest,
  listingSha256: digest,
  proposal: text,
  citations: z.array(citation).min(1),
}
const approval = {
  ...review,
  action: z.literal('approve'),
  expires: instant,
  supersedes: text.nullable(),
}
const credit = z.strictObject({
  ...approval,
  field: z.literal('retailer'),
  offerType: z.literal('MARKET'),
  slot: z.literal('RETAILER/OTHER/singleTariff/P1Y'),
  unit: z.literal('AUD/KWH'),
  value: z.strictObject({
    basis: z.literal('corrected'),
    audPerKWh: price,
    gst: z.literal('excluded'),
    applies: z.literal('revision'),
  }),
})
export const decision = z.union([
  ...regionalFinding.options.map((option) => option.extend(approval)),
  credit,
  z.strictObject({ ...review, action: z.literal('reject') }),
  z.strictObject({ ...identity, action: z.literal('revoke'), decision: text }),
])
type Decision = z.infer<typeof decision>
type Approval = Extract<Decision, { action: 'approve' }>
const journal = z.strictObject({ version: z.literal(1), events: z.array(decision) })
const pointer = (root: string) => join(root, 'decisions.json')

/** Preserve both original detail bytes and the reconciled listing for exact offline replay. */
export function preserve(
  root: string,
  capture: Capture,
  area: Pick<Scope, 'postcode' | 'distributor'>,
) {
  const { scope } = observe(capture, area)
  return {
    scope,
    sha256: put(root, capture.raw),
    listingSha256: put(root, Buffer.from(canonical(capture.listing))),
  }
}

/** Recheck the archived offer identity before relying on any reviewed fields. */
export function evidence(
  root: string,
  event: Pick<Approval, 'scope' | 'sha256' | 'listingSha256'>,
) {
  const { scope, sha256, listingSha256 } = event
  const listing = page.shape.data.shape.plans.element.parse(
    JSON.parse(read(root, listingSha256).toString()),
  )
  const source = observe(
    { endpoint: scope.endpoint, raw: read(root, sha256), listing, sha256 },
    scope,
  )
  if (!sameScope(source.scope, scope)) throw Error('Wrong evidence revision')
  return source
}

function correction(
  root: string,
  event: Extract<Approval, { field: 'retailer' }>,
): CreditCorrection {
  const source = evidence(root, event)
  return { id: event.id, targets: [creditTarget(source)], value: event.value }
}

function validate(root: string, events: Decision[]) {
  for (const item of events) {
    if (item.action === 'revoke') continue
    for (const ref of item.citations) {
      if (!read(root, ref.sha256).toString().includes(ref.quote))
        throw Error('Missing citation quote')
    }
    const source = evidence(root, item)
    if (item.action === 'reject') continue
    if (item.field === 'retailer') creditTarget(source)
    else regionalPin(item.scope, item.sha256, item)
  }
  const end = events.at(-1)
  if (end) activeAt(events, end.at)
}

/** Revalidate a saved journal or its current head, including references and transitions. */
export function history(root: string, revision?: string) {
  const path = pointer(root)
  if (revision === undefined && !existsSync(path))
    return { revision: null, events: [] as Decision[] }
  const id =
    revision ??
    z.strictObject({ revision: digest }).parse(JSON.parse(readFileSync(path, 'utf8'))).revision
  const { events } = journal.parse(JSON.parse(read(root, id).toString()))
  validate(root, events)
  return { revision: id, events }
}

/** Append a human action under the collector lock. Only publish a fully replayable journal. */
export function record(root: string, input: unknown) {
  return exclusive(root, async () => {
    const event = decision.parse(input)
    const events = [...history(root).events, event]
    validate(root, events)
    const revision = put(root, Buffer.from(canonical({ version: 1, events })))
    atomic(pointer(root), { revision })
    return revision
  })
}

/** Resolve private decisions at a fixed build instant. Rejections never grant authority. */
export function replay(root: string, at: string, revision?: string) {
  const saved = history(root, revision)
  const active = activeAt(saved.events, at)
  return {
    ...saved,
    active,
    credits: active.flatMap((event) =>
      event.field === 'retailer' ? [correction(root, event)] : [],
    ),
  }
}
