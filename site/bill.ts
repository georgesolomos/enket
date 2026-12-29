import { html, byId, field, action, select, type Result } from './html.ts'
import {
  householdRates,
  rateDraft,
  rowError,
  days,
  limits,
  newPeriod,
  preview,
  sides,
  title,
  week,
  type Draft,
  type Side,
  type DraftPeriod,
} from './ui/household.ts'
import { priceStyle, describePrice, type PriceBand } from './ui/prices.ts'
import { request, type Query } from '../src/national/request.ts'

function row(side: Side, x: DraftPeriod, i: number) {
  const id = side + i
  return html`<fieldset id="${id}">
    <legend>${title[side]} ${i + 1}</legend>
    <div class="bill-grid">
      <label
        >From<input id="${id}-from" type="time" value="${x.from}" aria-describedby="${id}-error"
      /></label>
      <label>Until<input id="${id}-until" type="time" value="${x.until}" /></label>
      <label>Rate ($/kWh)<input id="${id}-price" inputmode="decimal" value="${x.price}" /></label>
      ${select(id + '-days', 'Days', days, x.days)}
    </div>
    <strong id="${id}-overnight"></strong>
    ${select(id + '-limit', 'Allowance', limits, x.limit)}
    <div id="${id}-cap" hidden>
      <label>First (kWh)<input id="${id}-first" inputmode="decimal" value="${x.first}" /></label>
      <label>Then ($/kWh)<input id="${id}-excess" inputmode="decimal" value="${x.excess}" /></label>
    </div>
    <p class="bill-error" id="${id}-error"></p>
    ${action('remove-' + side + '-' + i, 'Remove ' + title[side] + ' period ' + (i + 1))}
  </fieldset>`
}
function track(side: Side, rows: DraftPeriod[]) {
  return html`<h3>${title[side]} periods</h3>
    <div id="${side}-periods">${rows.map((x, i) => row(side, x, i))}</div>
    ${action('add-' + side, 'Add time period · ' + title[side])}`
}
function editor(m: Draft, solar: boolean) {
  return html`<p>
      Enter dollars including GST for this supply. Outside these periods the default rates apply.
      Leave unknown credits blank.
    </p>
    <label>Reference name<input id="title" required maxlength="150" value="${m.name}" /></label>
    <label
      >Daily supply ($/day)<input id="supply" required inputmode="decimal" value="${m.supplyAUD}"
    /></label>
    <label
      >Ordinary imports ($/kWh)<input
        id="ordinary"
        required
        inputmode="decimal"
        value="${m.usageAUDPerKWh}"
    /></label>
    ${solar &&
    html`<label
      >Direct credit ($/kWh)<input id="credit" inputmode="decimal" value="${m.directAUDPerKWh}"
    /></label>`}
    <p>
      For free hours, choose No cap or enter the allowance and excess rate. Your home uses the
      allowance first.
    </p>
    ${track('buy', m.buy)}${solar && track('sell', m.sell)}
    ${select('weekday', 'Preview local day', Object.fromEntries(week.entries()), '2')}
    <div id="price-preview"></div>
    <p>
      Local time. Direct solar only. Seasonal changes, controlled load, extra fees and rewards are
      excluded.
    </p>
    <p class="bill-error" role="alert" id="manual-error"></p>
    <button class="primary">Use household rates</button>`
}
function readRows(side: Side) {
  return Array.from(byId(side + '-periods').children, ({ id }) => {
    const get = (key: string) => field(id + '-' + key).value
    const x = {
      from: get('from'),
      until: get('until'),
      price: get('price'),
      days: get('days') as DraftPeriod['days'],
      limit: get('limit'),
      first: get('first'),
      excess: get('excess'),
    }
    byId(id + '-cap').hidden = x.limit !== 'limited'
    byId(id + '-overnight').textContent = x.until && x.until < x.from ? 'Ends the next day.' : ''
    return x
  })
}
function clock(bands: PriceBand[]) {
  function minute(t: string) {
    return Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
  }
  return html`${sides.map((side) => {
    const list = bands.filter((x) => x.track === side)
    if (!list.length) return ''
    return html`<strong>${title[side]}</strong>
      <div class="bill-clock" aria-hidden="true">
        ${list.map(
          (x) =>
            html`<i
              class="${priceStyle(x)}"
              style="flex:${minute(x.until) - minute(x.from)}"
              title="${describePrice(x)}"
            ></i>`,
        )}
      </div>
      ${list.map((x) => html`<p>${describePrice(x)}</p>`)}`
  })}`
}
function supply(q: Query, r: Result) {
  return { distributor: r.distributor, postcode: q.home.postcode, solar: q.home.solar }
}
function inspect(q: Query, r: Result, attempted: boolean) {
  const home = supply(q, r)
  const saved = rateDraft(home, q.manual)
  const draft = {
    name: field('title').value,
    supplyAUD: field('supply').value,
    usageAUDPerKWh: field('ordinary').value,
    directAUDPerKWh: home.solar ? field('credit').value : saved.directAUDPerKWh,
    buy: readRows('buy'),
    sell: home.solar ? readRows('sell') : saved.sell,
  }
  const parsed = householdRates(draft, home)
  const zone = r.comparison.assumptions.zone
  byId('price-preview').innerHTML =
    parsed.success && zone
      ? clock(preview(parsed.data, home.solar, Number(field('weekday').value), zone)).value
      : ''
  for (const side of sides) {
    if (side === 'sell' && !home.solar) continue
    draft[side].forEach((_, i) => {
      const issue = attempted ? rowError(parsed, side, i) : ''
      byId(side + i + '-error').textContent = issue
      field(side + i + '-from').setAttribute('aria-invalid', String(!!issue))
    })
  }
  byId('manual-error').textContent =
    attempted && !parsed.success
      ? 'Check the highlighted periods and enter a name, daily charge and positive ordinary rate in dollars, up to 8 decimal places.'
      : ''
  return { parsed, draft }
}
export function openBill(q: Query, r: Result) {
  const form = byId('manual')
  const home = supply(q, r)
  const source = q.manual ?? r.comparison.versions[q.current ?? '']
  form.innerHTML = editor(rateDraft(home, source), home.solar).value
  let tried = false
  form.oninput = () => inspect(q, r, tried)
  form.onsubmit = () => {
    tried = true
  }
  form.onclick = (e) => {
    const button = (e.target as HTMLElement).closest('button')
    if (button?.type !== 'button') return
    e.stopPropagation()
    const [op, side, index] = button.id.split('-')
    if (side !== 'buy' && side !== 'sell') return
    const rows = readRows(side)
    if (op === 'add') rows.push(newPeriod())
    else rows.splice(Number(index), 1)
    byId(side + '-periods').innerHTML = html`${rows.map((x, i) => row(side, x, i))}`.value
    inspect(q, r, tried)
    byId(op === 'add' ? side + (rows.length - 1) + '-from' : 'add-' + side).focus()
  }
  inspect(q, r, false)
}
export function manual(q: Query, r: Result) {
  const { parsed } = inspect(q, r, true)
  if (!parsed.success) {
    byId('manual').querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }
  return request.parse({ ...q, current: undefined, manual: parsed.data })
}
