import { reserveFor, request, type Query, type HomeRequest } from '../src/national/request.ts'
import { action, byId, field, html, select, toggle } from './html.ts'

function ownership(id: string, label: string, value?: boolean) {
  return html`<fieldset>
    <legend>Do you have ${label}?</legend>
    <div class="options">
      ${['Yes', 'No'].map(
        (v) =>
          html`<label
            ><input
              type="radio"
              name="${id}"
              value="${v}"
              ${value === (v === 'Yes') ? 'checked' : ''}
              required
            />${v}</label
          >`,
      )}
    </div>
  </fieldset>`
}
const labels = {
  solarKW: 'Solar size (kW)',
  usableKWh: 'Usable battery (kWh)',
  reserveKWh: 'Reserve floor (kWh)',
  exportLimitKW: 'Export limit (kW)',
  importLimitKW: 'Import limit (kW)',
  inverterKW: 'Shared inverter (kW)',
  heatingKW: 'Winter midday load (kW)',
  eveningKWh: 'Evening demand (kWh)',
  overnightKWh: 'Overnight use (kWh)',
  summerMiddayKWh: 'Summer midday use (kWh)',
  summerSolarPercent: 'Summer solar (%)',
  winterSolarPercent: 'Winter solar (%)',
  solarYieldKWhPerKW: 'Solar yield (kWh/kW/day)',
}
type Metric = keyof typeof labels
function metric(id: Metric, value: number | undefined, hint: string | number, min = 0, max = 100) {
  const step = id === 'reserveKWh' ? '0.001' : '0.01'
  return html`<label id="box-${id}"
    >${labels[id]}<input
      type="number"
      inputmode="decimal"
      min="${min}"
      max="${max}"
      step="${id.endsWith('Percent') ? '1' : step}"
      id="${id}"
      value="${value}"
      placeholder="${hint}"
  /></label>`
}
export function entry(q?: Query) {
  const h = q?.home
  return html`<section class="intro">
    <div>
      <p class="kicker">Electricity plans · Australia</p>
      <h1>Make the most of your power.</h1>
      <p>Compare when to buy, charge or sell. See how a winter day changes the numbers.</p>
      <svg class="land" aria-hidden="true" viewBox="0 0 500 224">
        <circle cx="372" cy="87" r="81" fill="#ffca56" />
        <path fill="#9fcdb9" d="M0 165Q145 49 290 126T500 110V224H0" />
        <path fill="#48927f" d="M0 181Q124 130 246 181Q372 110 500 161V224H0" />
        <path fill="#fdf8e7" d="M80 122H333V199H80z" />
        <path fill="#dfb07e" d="M80 122 139 60l63 62v77H80" />
        <path fill="#143d40" d="M65 123 135 49H287L354 123H190L135 66 82 123" />
        <path
          fill="#3f8188"
          stroke="#b7e4dc"
          stroke-width="2"
          d="M163 60H279l48 51H211ZM187 85h116M201 60l48 51M240 60l48 51"
        />
        <path fill="#0a4944" d="M115 142h43v57h-43zM225 141h78v37h-78z" />
        <path stroke="#fff5dc" stroke-width="4" d="M264 141v38" />
        <path fill="#163f3a" d="M0 184Q120 168 270 195T500 171V224H0" />
        <path
          fill="#266456"
          d="M387 201q-8-64 36-119 20 30-36 119m-5-2q-49-60-24-86 30 24 24 86m9 1q14-73 67-69 0 29-67 69"
        />
      </svg>
    </div>
    <form id="entry" autocomplete="off">
      <h2>${q ? 'Change home' : 'Your home'}</h2>
      <label
        >Postcode<input
          id="postcode"
          value="${h?.postcode}"
          inputmode="numeric"
          pattern="[0-9]{4}"
          placeholder="4 digits"
          required
      /></label>
      ${ownership('solar', 'solar', h?.solar)}${metric(
        'solarKW',
        h?.solarKW,
        'Optional · 10 kW example',
        0.01,
      )}
      ${ownership('battery', 'a battery', h?.battery)}${metric(
        'usableKWh',
        h?.usableKWh,
        'Optional · 32 kWh example',
        0.01,
      )}
      ${h?.reserveKWh !== undefined &&
      html`<p>
        Reserved · ${h.reserveKWh} kWh. Lower this in assumptions before reducing capacity below it.
      </p>`}
      <button class="primary">Compare plans</button>
      <div class="tools">
        ${action('example', 'Try Adelaide example')}${action('load', 'Open local file')}${q &&
        action('cancel', 'Cancel')}
      </div>
    </form>
  </section>`
}
function owns(id: string) {
  return (
    document.querySelector<HTMLInputElement>('input[name="' + id + '"]:checked')?.value === 'Yes'
  )
}
export function sizes() {
  for (const [id, on] of [
    ['solarKW', owns('solar')],
    ['usableKWh', owns('battery')],
  ] as const) {
    byId('box-' + id).hidden = !on
    field(id).disabled = !on
  }
}
function readNumber(id: string) {
  const input = field(id)
  return input.disabled || input.value === '' ? undefined : input.valueAsNumber
}
export function first(q?: Query) {
  const solar = owns('solar'),
    battery = owns('battery')
  const home = {
    ...q?.home,
    postcode: field('postcode').value,
    solar,
    battery,
    solarKW: readNumber('solarKW'),
    usableKWh: readNumber('usableKWh'),
  }
  if (!solar) {
    home.solarYieldKWhPerKW = undefined
    home.summerSolarPercent = 100
    home.winterSolarPercent = 100
    home.exportLimitKW = 10
  }
  if (!battery) {
    home.reserveKWh = undefined
    home.freeCharging = 'ask'
  }
  if (!battery && !solar) home.inverterKW = 10

  const base: HomeRequest = { ...q, at: new Date().toISOString(), home }
  if (!battery)
    Object.assign(base, {
      strategy: 'balanced',
      gridCharging: 'ask',
      vpp: 'ask',
      retailerControl: 'ask',
      noVppOnly: false,
    })
  if (!solar || !battery)
    Object.assign(base, {
      saleSharePercent: undefined,
      storedSales: 'ask',
      eveningBoostOnly: false,
      exportPair: undefined,
    })
  return request.parse(base)
}

export const strategies = {
  'set-and-forget': 'Set and forget',
  balanced: 'Balanced',
  'maximise-earnings': 'Maximise earnings',
}
export function defaultShare(q: Query) {
  if (q.strategy === 'set-and-forget' || q.storedSales === 'decline') return 0
  return q.saleSharePercent ?? (q.strategy === 'balanced' ? 50 : 100)
}
export function routine(q: Query) {
  if (!q.home.battery) return html``
  let description = 'Use worthwhile refills and keep a buffer for later.'
  if (q.strategy === 'set-and-forget')
    description =
      'Use a recurring free timer where possible. Skip paid refills and scheduled sales.'
  if (q.strategy === 'maximise-earnings')
    description = 'Use active timers or automation. Less energy may remain for later.'
  return html`<div class="routine">
    ${select('strategy', 'Battery routine', strategies, q.strategy)}<span
      >${description}
      ${q.home.solar &&
      `Offer ${defaultShare(q)}% of spare stored solar after household needs and reserve.`}</span
    >
  </div>`
}
function willingness(id: string, title: string, value: string, disabled = false) {
  const options: Record<string, string> = {
    ask: 'Explore · ask first',
    allow: 'Willing to try',
    decline: 'No',
  }
  if (id === 'freeCharging') options['only'] = 'Free hours only'
  if (disabled) return html`<p>${title} is inactive. ${options[value]} remains saved.</p>`
  return select(id, title, options, value)
}
function editedValues(q: Query) {
  const h = q.home
  const defaults = request.parse({
    at: q.at,
    home: { postcode: h.postcode, battery: h.battery, solar: h.solar },
  }).home
  const edits = (Object.keys(labels) as Metric[])
    .filter((k) => h[k] !== undefined && h[k] !== defaults[k])
    .map((k) => labels[k])
  if (q.saleSharePercent !== undefined) edits.push('Stored share')
  if (q.closeThresholdAUD !== 50) edits.push('Close threshold')
  if (Object.keys(q.rewardPercent).length) edits.push('Reward frequency')
  if (!q.payment.directDebit || !q.payment.payOnTime) edits.push('Payment discounts')
  return edits
}
export function settings(q: Query) {
  const h = q.home
  const edits = editedValues(q)
  return html`<details id="settings">
    <summary>
      Comparison assumptions · ${h.heatingKW} kW winter · ${h.eveningKWh} kWh evening
      ${h.battery && `· ${h.reserveKWh ?? reserveFor(h.usableKWh ?? 32)} kWh reserve`}
    </summary>
    <form id="adjust" autocomplete="off">
      <p>
        Example demand · Midday use from 11–15, evening use from 16–20 and overnight use from
        midnight to 4 am. Seasonal examples count use before 4 am with the previous evening.
        Standalone timers use your heating load in both examples. Enter a whole-home import limit
        only if you know it. Leave it blank to apply no connection cap. Inverter and plan limits
        still apply. ${h.battery && 'Leave the reserve blank to protect 10% of usable capacity.'}
      </p>
      <p>
        Changes to example quantities · ${edits.join(', ') || 'None'}. Clear a quantity to restore
        its example.
      </p>
      <div class="grid">
        ${metric('heatingKW', h.heatingKW, 4.7)} ${metric('summerMiddayKWh', h.summerMiddayKWh, 4)}
        ${metric('overnightKWh', h.overnightKWh, 4)}${metric(
          'eveningKWh',
          h.eveningKWh,
          8,
        )}${metric('importLimitKW', h.importLimitKW, 'Optional')}
        ${(h.solar || h.battery) && metric('inverterKW', h.inverterKW, 10)}
        ${h.solar && [
          metric('exportLimitKW', h.exportLimitKW, 10),
          metric('solarYieldKWhPerKW', h.solarYieldKWhPerKW, 'Local monthly means', 0, 24),
          metric('summerSolarPercent', h.summerSolarPercent, 100, 0, 150),
          metric('winterSolarPercent', h.winterSolarPercent, 100, 0, 150),
        ]}
        ${h.battery &&
        metric('reserveKWh', h.reserveKWh, reserveFor(h.usableKWh ?? 32), 0, h.usableKWh ?? 32)}
        <label
          >Close below ($/year)<input
            id="close"
            max="90071992547409"
            type="number"
            min="0"
            step="0.01"
            required
            value="${q.closeThresholdAUD}"
        /></label>
      </div>
      ${h.battery &&
      html`<h3>What you’re willing to do</h3>
        <p>
          Willingness never grants permission. Refusing grid charging stops all grid refills.
          Refusing free charging alone leaves paid refills and free household use intact. Timers
          never resell grid energy.
        </p>
        <div class="grid">
          ${willingness('gridCharging', 'Grid charging', q.gridCharging)}
          ${willingness(
            'freeCharging',
            'Free grid charging',
            h.freeCharging,
            q.gridCharging === 'decline',
          )}
          ${h.solar && willingness('storedSales', 'Sell stored solar', q.storedSales)}
          ${willingness('vpp', 'Virtual power plant (VPP)', q.vpp)}
          ${willingness('retailerControl', 'Retailer control', q.retailerControl)}
          ${h.solar &&
          html`<label
            >Spare solar offered (%)<input
              id="share"
              type="number"
              min="0"
              max="100"
              placeholder="${defaultShare(q)}"
              value="${q.saleSharePercent}"
              ${q.strategy === 'set-and-forget' || q.storedSales === 'decline' ? 'disabled' : ''}
          /></label>`}
        </div>
        <p>
          Charging and discharge each retain 95%.
          ${h.solar &&
          'Direct solar exports are separate. Set and forget or declining sales disables the share. Changing routines resets it.'}
        </p>`}
      <h3>Payment discounts</h3>
      <div class="tools">
        ${toggle('directDebit', 'Direct debit', q.payment.directDebit)}${toggle(
          'payOnTime',
          'Pay on time',
          q.payment.payOnTime,
        )}
      </div>
      <p>
        Examples only. Confirm eligibility and combinations. No payments are authorised. One-off
        credits are excluded.
      </p>
      <div class="tools">
        <button class="primary">Apply changes</button>${action('defaults', 'Reset example values')}
      </div>
    </form>
  </details>`
}
export function adjusted(q: Query) {
  const home = { ...q.home }
  for (const k of [
    'exportLimitKW',
    'importLimitKW',
    'inverterKW',
    'heatingKW',
    'eveningKWh',
    'overnightKWh',
    'summerMiddayKWh',
    'summerSolarPercent',
    'winterSolarPercent',
    'reserveKWh',
    'solarYieldKWhPerKW',
  ] as const)
    if (byId(k)) Object.assign(home, { [k]: readNumber(k) })
  return request.parse({
    ...q,
    home: { ...home, freeCharging: field('freeCharging')?.value ?? home.freeCharging },
    saleSharePercent:
      field('share') && !field('share').disabled ? readNumber('share') : q.saleSharePercent,
    closeThresholdAUD: readNumber('close'),
    ...Object.fromEntries(
      ['gridCharging', 'storedSales', 'vpp', 'retailerControl']
        .filter(byId)
        .map((id) => [id, field(id).value]),
    ),
    payment: { payOnTime: field('payOnTime').checked, directDebit: field('directDebit').checked },
  })
}
