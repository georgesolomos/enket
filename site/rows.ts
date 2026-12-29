import {
  html,
  amount,
  energy,
  action,
  type Row,
  type Model,
  type Result,
  type Band,
  type Day,
} from './html.ts'
import { age, words, name, daily, lead, conditions } from './words.ts'
import type { Query } from '../src/national/request.ts'

const rate = (v: string | null) => (v === null ? 'Rate unknown' : '$' + v + '/kWh')
function tier(b: Band) {
  if (!b.tier) return ''
  const t = b.tier
  if (t.firstKWh === null) return ' · Allowance unknown'
  return ` · First ${t.firstKWh} kWh/day${t.shared ? ' shared, house first' : ''} · then ${rate(t.excessAUDPerKWh)}`
}
function percent(time: string) {
  return ((Number(time.slice(0, 2)) + Number(time.slice(3)) / 60) * 100) / 24
}
function strip(b: Band) {
  const from = percent(b.from),
    until = percent(b.until)
  const block = (x: number, end: number) => html`<i style="left:${x}%;width:${end - x}%"></i>`
  return html`<div class="rail ${b.track}" aria-hidden="true">
    ${from < until ? block(from, until) : [block(0, until), block(from, 100)]}
  </div>`
}
const track = { buy: 'Buy', charge: 'Charge', sell: 'Sell' }
function band(b: Band) {
  const solar = ['solar-for-house', 'spare-solar'].includes(b.action)
  return html`<div class="band">
    <div>
      <strong>${track[b.track]}</strong> · ${words([b.action])}
      ${b.basis !== 'routine' && '(' + words([b.basis]) + ')'}
    </div>
    ${strip(b)}
    <div>
      ${b.from}–${b.until} · ${energy(b.kWh)}
      ${!solar && ' · ' + rate(b.priceAUDPerKWh)}${tier(b)}${b.excessKWh != null &&
      b.excessKWh !== '0' &&
      ' · ' + energy(b.excessKWh) + ' excess'}
    </div>
  </div>`
}
function breakdown(day: Day, c: Model) {
  const h = c.assumptions
  return html`<p>
      Purchases ${amount(day.purchasesAUD)} · payment discount ${amount(day.paymentDiscountAUD)} ·
      reward ${amount(day.lowImportRewardAUD)}
      ${h.solar && ' · export credit ' + amount(day.creditAUD)}
    </p>
    ${h.solar &&
    html`<p>
      Inverter clipping ${energy(day.clippedKWh)} · curtailed ${energy(day.curtailedKWh)}
      ${h.battery && ' · input for stored sales ' + energy(day.storedSaleInputKWh)}
    </p>`}
    ${day.effort.length > 0 && html`<p>Effort · ${words(day.effort)}</p>`}`
}
function examples(r: Row) {
  const d = r.day
  if (d)
    return html`<p>
        Separate example days including supply and GST where priced. 2 kWh midday,
        ${d.generalUseKWh.evening} kWh evening, 4 kWh overnight. Fixed flows ignore seasonal yield.
      </p>
      <p>
        Unchanged ${amount(d.unchangedAUD)} · move appliances
        ${amount(d.moveAppliances.purchasesAUD)}
      </p>
      ${d.gridRefill &&
      html`<p>
        Instead, buy 6 kWh for storage · ${amount(d.gridRefill.purchasesAUD)}. Delivers
        ${energy(d.gridRefill.deliveredKWh)}.
      </p>`}
      ${d.spareSolar &&
      html`<p>
        Instead, store 6 kWh otherwise curtailed · ${amount(d.spareSolar.purchasesAUD)}. Lost credit
        unknown.
      </p>`}`
  const s = r.shift?.comparison
  if (s)
    return html`<p>
      Energy alone · noon ${amount(s.noonAUD)} vs evening ${amount(s.eveningAUD)}. Check units, tax
      and demand charges.
    </p>`
  return ''
}
function timers(r: Row, b: Row['timeline'][number]) {
  const d = r.datedExamples
  if (!d) return ''
  const t = b.period === 'current' ? r.currentTimer : d[b.period as keyof typeof d]
  if (!t || t.status === 'held') return ''
  return html`<p>
    Listed locally ${t.listedLocal.from}–${t.listedLocal.until}.
    ${t.status === 'physical-only' &&
    `Physical room only · ${energy(t.charging.usefulInputKWh)} useful input, no verified free allocation.`}
  </p>`
}
function facts(r: Row, q: Query) {
  const f = r.facts
  if (f.kind === 'dated')
    return html`<p>
      Listing · ${f.listedPrice} (${f.unit}) · ${f.clock} · ${words([f.basis])}. Compare opening and
      noon separately.
    </p>`
  if (f.kind === 'shift')
    return html`<p>Listed noon ${f.noon}, evening ${f.evening} (${f.unit}).</p>`
  if (f.kind === 'strategy')
    return html`<p>Daily supply · ${f.rates ? '$' + f.rates.dailyAUD : 'Unknown'}</p>`
  return html`<p>
      Daily supply · ${f.supplyAUD === null ? 'Unknown' : '$' + f.supplyAUD}. Supply and purchase
      rates ${f.purchaseGST === 'included' ? 'include GST' : 'before 10% GST'}, before payment
      discounts.
    </p>
    ${f.payment &&
    html`<p>
      ${f.payment.onTime}% off supply and purchases for paying on time, plus ${f.payment.debit}%
      with direct debit when on time.
    </p>`}
    ${f.reward &&
    html`<form id="reward-${f.key}">
      <label
        >Reward frequency (%)<input
          type="number"
          id="frequency-${f.key}"
          step="1"
          min="0"
          max="100"
          required
          value="${q.rewardPercent[f.key] ?? f.reward.examplePercent}"
      /></label>
      <p>
        Test $${f.reward.noEveningImportsAUD} on days without evening imports. Example
        ${f.reward.examplePercent}%. Try zero to exclude. Confirm access.
      </p>
      <button>Test reward</button>
    </form>`}
    ${q.home.solar &&
    html`<p>
      Listed direct credit · ${rate(f.schedule?.sell.default ?? f.directAUDPerKWh)}. Applies ·
      ${typeof f.creditDates === 'object' && f.creditDates
        ? f.creditDates.from + ' to ' + f.creditDates.through
        : (f.creditDates ?? 'dates unknown')}
    </p>`}
    ${r.period &&
    html`<p>
      ${f.schedule ? 'Dated examples with seasonal mean costs' : 'Fixed prices'} · ${r.period.from}
      to ${r.period.through}. Summer October–March and winter April–September use mean days. Solar
      hours describe production, not a dispatch schedule.
    </p>`}`
}
function details(r: Row, result: Result, q: Query) {
  const c = result.comparison,
    f = r.facts
  const source = result.sources[f.key]!
  return html`<details id="terms-${f.key}">
    <summary>Hours, rates &amp; conditions</summary>
    <p>
      ${f.offerType} · ${f.planId} · ${f.distributor} ·
      ${f.controlledLoad ? 'Separate controlled load' : 'General supply'} · ${words([f.enrolment])}
    </p>
    <p>
      Confirm · ${words(r.checks)} ${f.requires.length > 0 && ' · Requires ' + words(f.requires)}
    </p>
    <p>
      Eligibility and reward access need confirmation. ${q.home.solar && 'Check export rights.'}
      ${q.home.battery && 'Check grid charging, sale rights and control separately.'}
    </p>
    ${facts(r, q)}${examples(r)}
    ${r.timeline.map(
      (p) =>
        html`<h4>${words([p.period])} ${p.date} · local time</h4>
          ${timers(r, p)}${p.gaps.length > 0 && html`<p class="warning">${words(p.gaps)}</p>`}
          ${p.bands.filter((b) => c.explanations.tracks.includes(b.track)).map(band)}
          ${p.period === 'summer' && r.summer && breakdown(r.summer, c)}${p.period === 'winter' &&
          r.winter &&
          breakdown(r.winter, c)}`,
    )}
    <p>
      Effective ${f.effectiveFrom} · end ${f.effectiveTo ?? 'unknown'} · reviewed ${f.reviewedAt} ·
      review expiry ${f.expiresAt ?? 'unspecified'}
    </p>
    <p>
      Observed ${source.observedAt} · ${age(source.ageMs)} ${source.stale && ' · stale'}
      ${source.failed && ' · last check failed'}
    </p>
    <small>Exact key · ${f.key}</small>
  </details>`
}
export function saving(c: Model, key: string) {
  const ref = c.reference
  if (!ref || ref.key === key) return ''
  const gap = ref.status === 'indicative' && ref.differences[key]
  if (!gap) return 'Saving unavailable'
  if (gap.tie) return 'Same yearly cost'
  const price = gap.differenceAUD === '0' ? '< $0.01' : amount(gap.differenceAUD.replace('-', ''))
  return (
    (gap.cheaperKey === key ? 'Save ' + price : 'Pay ' + price + ' more') +
    '/year' +
    (gap.close ? ' · Close' : '')
  )
}
function daySummary(day: Day, c: Model) {
  const h = c.assumptions
  return html`<div>
    <strong>${daily(day)}</strong>/day
    ${day.freeHouseKWh !== null &&
    html`<span>${energy(day.freeHouseKWh)} house in free tier</span>`}
    ${h.battery &&
    day.freeChargeKWh !== null &&
    html`<span>${energy(day.freeChargeKWh)} refill free</span>`}
    ${h.solar && html`<span>${energy(day.directSolarKWh)} direct solar</span>`}
  </div>`
}
export function row(key: string, result: Result, q: Query) {
  const c = result.comparison,
    r = c.versions[key]!,
    f = r.facts
  const { starred, kept, pin } = r.saved
  return html`<article aria-labelledby="name-${key}" class="${pin ? 'pin' : ''}">
    <div class="row">
      <div>
        <small>${f.endpoint} · ${pin ? 'Current plan' : words([r.switching])}</small>
        <h3 id="name-${key}">${name(c, key)}</h3>
        ${!r.visible && html`<strong>Outside filters</strong>`}
        <p>${lead(r, c)}</p>
      </div>
      ${r.summer &&
      r.winter &&
      html`<div><small>Summer</small>${daySummary(r.summer, c)}</div>
        <div><small>Winter</small>${daySummary(r.winter, c)}</div>`}
      <div>
        <small>Indicative year</small
        ><strong class="price"
          >${r.annualAUD.status === 'held' ? 'Unpriced' : amount(r.annualAUD.value)}</strong
        >${saving(c, key)}
      </div>
    </div>
    ${conditions(r)}
    <div class="tools">
      ${action('star-' + key, starred ? '★ Remove star' : '☆ Shortlist')}${action(
        'keep-' + key,
        kept ? 'Release version' : 'Keep version',
      )}${pin ? action('clear', 'Remove current') : action('pin-' + key, 'Use as current')}
    </div>
    ${details(r, result, q)}
  </article>`
}
