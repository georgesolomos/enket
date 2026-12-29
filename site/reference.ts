import { request, type Query } from '../src/national/request.ts'
import { daily } from './words.ts'
import {
  html,
  type Day,
  amount,
  byId,
  field,
  action,
  select,
  type Result,
  type Model,
} from './html.ts'
import { name, words } from './words.ts'

function hasDays(ref: object): ref is { summer: Day; winter: Day } {
  return 'summer' in ref && 'winter' in ref
}
export function pin(c: Model, q: Query) {
  const ref = c.reference
  if (!ref) return ''
  if (!q.manual && ref.status === 'indicative') return ''
  return html`<div class="warning">
    ${q.manual &&
    html`<strong>Household rates · ${q.manual.name}</strong>
      <p>
        $${q.manual.supplyAUD}/day · $${q.manual.usageAUDPerKWh}/kWh · 16–20
        $${q.manual.peakAUDPerKWh ?? q.manual.usageAUDPerKWh}/kWh · direct credit
        ${q.manual.directAUDPerKWh ?? 'unknown'} AUD/kWh
      </p>
      ${hasDays(ref) &&
      html`<p>Summer ${daily(ref.summer)} · Winter ${daily(ref.winter)} per day</p>`}`}
    ${ref.status === 'held'
      ? 'Current saving unavailable · ' + words(ref.reasons)
      : 'Indicative year ' + amount(ref.annualAUD)}
    ${!c.versions[ref.key] && action('clear', 'Remove current')}
  </div>`
}
// Only carry prices that have the identical tax and time basis in this editor.
function prefill(c: Model, q: Query) {
  if (q.manual) return q.manual
  const r = q.current ? c.versions[q.current] : undefined
  if (!r || r.status === 'review-inactive' || r.facts.kind !== 'recurring') return
  const f = r.facts
  if (f.purchaseGST !== 'included' || f.controlledLoad || f.payment || f.reward || f.sale) return
  const i = f.imports
  if (!i || i.window || i.night !== i.midday) return
  return {
    name: r.label,
    supplyAUD: f.supplyAUD,
    usageAUDPerKWh: i.midday,
    peakAUDPerKWh: i.peak,
    directAUDPerKWh: f.creditDates === 'revision' ? f.directAUDPerKWh : null,
  }
}
export function lookup(r: Result, q: Query) {
  const c = r.comparison
  const retailers = [...new Set(Object.values(c.versions).map((v) => v.facts.endpoint))].sort()
  const m = prefill(c, q)
  return html`<dialog id="dialog" aria-labelledby="lookup-title">
    <h2 id="lookup-title">Current plan</h2>
    <p>
      Search all active local versions, including plans outside filters. Keep the full suffix when
      searching by ID.
    </p>
    ${select(
      'retailer',
      'Retailer',
      Object.fromEntries(retailers.map((v) => [v, v])),
      retailers[0] ?? '',
    )}
    ${select('method', 'Find by', { name: 'Plan name', id: 'Exact plan ID' }, 'name')}
    <label>Plan name or ID<input type="search" id="needle" autocomplete="off" /></label>
    <div id="found"></div>
    <details>
      <summary>Enter or edit rates</summary>
      <form id="manual" autocomplete="off">
        <p>
          Household estimate for this supply only, GST included. Special windows, incentives, fees
          and tiers cannot be reproduced. A blank evening price uses the ordinary rate. Leave
          unknown credits blank.
        </p>
        <label
          >Reference name<input id="title" required maxlength="150" value="${m?.name ?? 'My plan'}"
        /></label>
        <label
          >Daily supply ($/day)<input
            id="supply"
            required
            inputmode="decimal"
            value="${m?.supplyAUD}"
        /></label>
        <label
          >Ordinary imports ($/kWh)<input
            id="ordinary"
            required
            inputmode="decimal"
            value="${m?.usageAUDPerKWh}"
        /></label>
        <label
          >Evening 16–20 ($/kWh)<input id="peak" inputmode="decimal" value="${m?.peakAUDPerKWh}"
        /></label>
        <label
          >Direct credit ($/kWh)<input
            id="credit"
            inputmode="decimal"
            value="${m?.directAUDPerKWh}"
        /></label>
        <p role="alert" id="manual-error"></p>
        <button class="primary">Use household rates</button>
      </form>
    </details>
    ${action('close', 'Cancel')}
  </dialog>`
}
export function find(c: Model) {
  const text = field('needle').value.trim()
  const id = field('method').value === 'id'
  const matches = Object.values(c.versions).filter(
    (r) =>
      r.facts.endpoint === field('retailer').value &&
      (id ? r.facts.planId === text : r.label.toLowerCase().includes(text.toLowerCase())),
  )
  byId('found').innerHTML = html`${!matches.length &&
  html`<p>No matching version. Check the retailer and suffix, enter rates or cancel.</p>`}
  ${matches.map(
    ({ facts: f }) =>
      html`<div class="option">
        <p>
          ${f.planId} · ${f.distributor} · ${f.effectiveFrom} ·
          ${f.controlledLoad ? 'controlled load' : 'general supply'} · ${words([f.enrolment])} ·
          ${f.kind === 'recurring' &&
          f.supplyAUD !== null &&
          'Daily supply $' + f.supplyAUD + ' · ' + words([f.purchaseGST])}
          <small>${f.key}</small>
        </p>
        ${action('choose-' + f.key, 'Use ' + name(c, f.key))}
      </div>`,
  )}`.value
}
export function manual(q: Query, r: Result) {
  const value = (id: string) => field(id).value.trim()
  const proposed = request.safeParse({
    ...q,
    current: undefined,
    manual: {
      name: value('title'),
      postcode: q.home.postcode,
      distributor: r.distributor,
      supplyAUD: value('supply'),
      usageAUDPerKWh: value('ordinary'),
      peakAUDPerKWh: value('peak') || undefined,
      directAUDPerKWh: value('credit') || undefined,
    },
  })
  if (!proposed.success)
    byId('manual-error').textContent =
      'Enter a name and prices in dollars up to 8 decimal places. Import rates must be positive. Other prices can be zero.'
  return proposed.data
}
