import { describePeriod, sides, title } from './ui/household.ts'
import { householdPeriods, type Query } from '../src/national/request.ts'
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
        $${q.manual.supplyAUD}/day · Buy $${q.manual.usageAUDPerKWh}/kWh
        ${q.home.solar &&
        ' · Direct credit ' + (q.manual.directAUDPerKWh ?? 'unknown') + ' AUD/kWh'}
      </p>
      ${sides.map(
        (side) =>
          (side === 'buy' || q.home.solar) &&
          householdPeriods(q.manual!)[side].map(
            (x) => html`<p>${title[side]} · ${describePeriod(x)}</p>`,
          ),
      )}
      ${hasDays(ref) &&
      html`<p>Summer ${daily(ref.summer)} · Winter ${daily(ref.winter)} per day</p>`}`}
    ${ref.status === 'held'
      ? 'Current saving unavailable · ' + words(ref.reasons)
      : 'Indicative year ' + amount(ref.annualAUD)}
    ${!c.versions[ref.key] && action('clear', 'Remove current')}
  </div>`
}
export function lookup(r: Result) {
  const c = r.comparison
  const retailers = [...new Set(Object.values(c.versions).map((v) => v.facts.endpoint))].sort()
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
      <form id="manual" autocomplete="off"></form>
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
