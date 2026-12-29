import {
  action,
  amount,
  energy,
  field,
  html,
  select,
  type Model,
  type Season,
  type Row,
} from './html.ts'
import { lead, name, words } from './words.ts'
import type { Query } from '../src/national/request.ts'

type Curve = NonNullable<Model['crossovers']['summer']>
type Priced = Extract<Curve, { status: 'indicative' }>
type Gap = Extract<Model['comparison']['selectedPair'], { status: 'indicative' }>
function gapText(c: Model, g: Gap['summer']) {
  if (g.tie) return 'Exact tie'
  const price = g.differenceAUD === '0' ? '< $0.01' : amount(g.differenceAUD.replace('-', ''))
  return name(c, g.cheaperKey) + ' lower by ' + price
}
function cheaper(curve: Priced, value: number) {
  let key = curve.leaderAtZero
  for (const t of curve.ties) {
    if (value < Number(t.fromKWh)) break
    if (value <= Number(t.throughKWh)) return null
    key = t.leaderAfter
  }
  return key
}
export function point(c: Model, id: Season) {
  const curve = c.crossovers[id]
  if (curve?.status !== 'indicative' || !field(id)) return
  const slider = field(id)
  const value = slider.valueAsNumber
  const key = cheaper(curve, value)
  const text = Number(value.toFixed(6)) + ' kWh · ' + (key ? name(c, key) + ' leads' : 'Tie')
  slider.setAttribute('aria-valuetext', text)
  field(id + '-out').textContent = text
}
function curveView(c: Model, id: Season) {
  const curve = c.crossovers[id]
  if (!curve || curve.status === 'held')
    return html`<p>${id} · ${words([curve?.reason ?? 'incomparable'])}</p>`
  return html`<div>
    <h4>${id}</h4>
    <label
      >${id} offer per day (kWh)<input
        type="range"
        id="${id}"
        min="0"
        max="${curve.maximumKWh}"
        step="any"
        value="0"
    /></label>
    <output id="${id}-out" for="${id}"></output>
    <p>0 to ${curve.maximumKWh} kWh</p>
    ${!curve.ties.length && html`<p>${name(c, curve.leaderAtZero)} leads throughout.</p>`}
    ${curve.ties.map(
      (t) =>
        html`<p>
          ${t.leaderBefore && name(c, t.leaderBefore) + ' leads below. '}Tie at
          ${t.fromKWh}${t.throughKWh !== t.fromKWh && '–' + t.throughKWh} kWh.
          ${t.leaderAfter && name(c, t.leaderAfter) + ' leads above.'}
        </p>`,
    )}
  </div>`
}
function bar(r: Row, season: Season, max: number) {
  const net = r[season]?.netAUD
  if (net?.status !== 'indicative') return html`<p>${season} · Unpriced</p>`
  const n = Number(net.value)
  const width = (Math.abs(n) * 50) / max
  return html`<div>
    ${season} · ${amount(net.value)}/day
    <div class="rail" aria-hidden="true">
      <i style="left:${n < 0 ? 50 - width : 50}%;width:${width}%"></i>
    </div>
  </div>`
}
function bars(c: Model) {
  const rows = c.comparison.displayKeys.map((k) => c.versions[k]!).filter((r) => r.summer)
  if (!rows.length) return ''
  const max = Math.max(
    0.01,
    ...rows.flatMap((r) =>
      [r.summer!, r.winter!].map((d) =>
        d.netAUD.status === 'indicative' ? Math.abs(Number(d.netAUD.value)) : 0,
      ),
    ),
  )
  return html`<h3>Seasonal costs</h3>
    <p>General use · daily credits left of centre, charges right.</p>
    ${rows.map(
      (r) =>
        html`<div class="bars">
          <strong>${name(c, r.facts.key)}</strong>${bar(r, 'summer', max)}${bar(r, 'winter', max)}
        </div>`,
    )}`
}
function compareColumn(c: Model, k: string) {
  const r = c.versions[k]
  if (!r) return html`<p>Missing revision</p>`
  return html`<div>
    <h3>${name(c, k)}</h3>
    <p>${lead(r, c)}</p>
    ${r.timeline.map(
      (p) =>
        html`<h4>${p.period}</h4>
          ${p.bands
            .filter((b) => c.explanations.tracks.includes(b.track) && b.kWh !== '0')
            .map(
              (b) => html`<p>${b.from}–${b.until}<br />${words([b.action])} · ${energy(b.kWh)}</p>`,
            )}${words(p.gaps)}`,
    )}
    <strong
      >${r.annualAUD.status === 'held'
        ? words(r.annualAUD.reasons)
        : amount(r.annualAUD.value) + '/year'}</strong
    >
  </div>`
}
export function charts(c: Model, q: Query) {
  const { displayKeys, selectedPair: g, comparableKeys } = c.comparison
  const options = Object.fromEntries(displayKeys.map((k) => [k, name(c, k)]))
  const pair =
    q.exportPair ?? (comparableKeys.length >= 2 ? comparableKeys : displayKeys).slice(0, 2)
  const shown = pair.length === 2 && pair.every((k) => displayKeys.includes(k))
  return html`<section class="chart">
    <h2 id="comparison" tabindex="-1">Side by side</h2>
    ${displayKeys.length > 1 &&
    html`<form id="pair">
      <div class="pair">
        ${select('left', 'First plan', options, pair[0]!)}${select(
          'right',
          'Second plan',
          options,
          pair[1]!,
        )}
      </div>
      <div class="tools"><button>Compare pair</button>${action('auto', 'Use automatic pair')}</div>
    </form>`}
    ${q.exportPair &&
    !shown &&
    html`<p class="warning">
      A selected version is missing or filtered. Clear filters or choose a new pair.
    </p>`}
    ${shown && html`<div class="pair">${pair.map((k) => compareColumn(c, k))}</div>`}
    ${g.status === 'held'
      ? html`<p>
          Yearly comparison unavailable. Check both versions, filters, conditions and complete
          prices.
        </p>`
      : html` <h3>${gapText(c, g)} ${g.close && ' · Financially close'}</h3>
          <p>
            Season totals · Summer ${gapText(c, g.summer)}. Winter ${gapText(c, g.winter)}.
            ${g.seasonalTradeOff && 'The lead changes with the season.'}
          </p>
          <p>
            Close means less than $${q.closeThresholdAUD}/year before rounding. A larger difference
            is no guarantee. Try changing export limits, winter demand or payment discounts.
          </p>`}
    ${q.home.solar &&
    q.home.battery &&
    html`<h3>When would stored sales change the lead?</h3>
      <p>
        Test a share of spare solar across all months. Actual sales can differ. This doesn’t change
        your settings.
      </p>
      <div class="pair">${curveView(c, 'summer')}${curveView(c, 'winter')}</div>`}
    ${bars(c)}
  </section>`
}
