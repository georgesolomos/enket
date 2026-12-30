/// <reference lib="dom" />
import { request, type Query } from '../src/national/request.ts'
import type { Visit, Reply, Response } from '../src/national/worker.ts'
import { action, byId, field, html, select, toggle, type Result, type Model } from './html.ts'
import { entry, first, sizes, settings, adjusted, routine } from './form.ts'
import { age, lead, name, words } from './words.ts'
import { charts, point } from './charts.ts'
import { openBill, manual } from './bill.ts'
import { pin, lookup, find } from './reference.ts'
import { save, restore, download, fileLimit } from './files.ts'
import { row } from './rows.ts'

const main = byId('main'),
  status = byId('status'),
  error = byId('error')
let active: Query | undefined
function query() {
  if (!active) throw Error('No active visit')
  return active
}
let choice: Visit['staticVisit']['choice']
let worker: Worker | undefined
let latest: string | undefined
let last: Response | undefined
let focus = 'heading'
let warning = ''
let reading = 0
let example = false
let previous: { home: Query | undefined; choice: typeof choice; postcode: string } | undefined
async function load(file: File) {
  const ticket = ++reading
  error.textContent = ''
  try {
    if (file.size > fileLimit) throw Error()
    const data = restore(await file.text())
    if (ticket !== reading) return
    previous = undefined
    example = false
    active = data.query
    choice = data.choice
    send(!last)
    warning = 'Imported settings. Saved amounts ignored. Check the catalogue and assumptions.'
  } catch {
    if (ticket === reading)
      error.textContent =
        'Could not open this file. Check version, units and supported settings (1 MiB maximum). Your answers are unchanged.'
  }
}
const input = document.createElement('input')
input.type = 'file'
input.accept = '.json'
input.onchange = () => {
  const f = input.files?.[0]
  input.value = ''
  if (f) void load(f)
}
const clean = {
  search: '',
  usage: 'any',
  shortlistOnly: false,
  freeHoursOnly: false,
  eveningBoostOnly: false,
  noVppOnly: false,
  circuit: 'unsure',
} as const

function start(edit = false) {
  reading++
  latest = undefined
  main.removeAttribute('aria-busy')
  if (!edit) {
    active = undefined
    previous = undefined
    example = false
    worker?.terminate()
    worker = undefined
    last = undefined
    choice = undefined
    warning = ''
  }
  byId('reset').hidden = !edit
  main.innerHTML = entry(edit ? query() : undefined).value
  sizes()
  status.textContent = error.textContent = ''
  field('postcode').focus()
}
function fail(message: string) {
  latest = undefined
  main.removeAttribute('aria-busy')
  error.textContent = message
  status.textContent = ''
  last = undefined
  main.innerHTML = html`<h1>Comparison paused</h1>
    ${action('refresh', 'Retry download')}${action('change', 'Change home')}`.value
}
function receive({ data }: MessageEvent<Reply>) {
  if (!latest || data.id !== latest) return
  latest = undefined
  if ('error' in data) {
    if (data.error === 'download') {
      warning = 'Update failed. Showing the last compatible catalogue if available.'
      send(false, focus)
      return
    }
    fail(
      data.error === 'input'
        ? 'Check your settings.'
        : 'No compatible comparison in memory. Retry when connected.',
    )
    return
  }
  last = data.response
  render(last)
}
function send(refresh = false, target = 'heading') {
  reading++
  focus = target
  if (refresh) warning = ''
  if (!worker) {
    worker = new Worker('/worker.js', { type: 'module' })
    worker.onmessage = receive
    worker.onerror = (e) => {
      if (e.currentTarget !== worker) return
      e.preventDefault()
      worker?.terminate()
      worker = undefined
      fail('Calculator could not load.')
    }
  }
  latest = crypto.randomUUID()
  query().at = new Date().toISOString()
  const visit: Visit = { id: latest, staticVisit: { query: query(), choice, refresh } }
  main.setAttribute('aria-busy', 'true')
  error.textContent = ''
  status.textContent = 'Comparing…'
  byId('reset').hidden = false
  worker.postMessage(visit)
}
function routeView({ route, freshness }: Response) {
  if (freshness.clockBehind) return html`<h1>Check the device clock</h1>`
  if (route.status === 'choose-network' || route.status === 'network-mismatch') {
    const town = 'confirmArea' in route && route.confirmArea
    return html`<h1>Confirm your network</h1>
      <p>
        Check the distributor on your bill.
        ${town
          ? 'Confirm the exact area before continuing.'
          : 'More than one network may supply this postcode.'}
      </p>
      ${route.networks.map((n, i) => action('network-' + i, town ? n + ' · ' + town : n))}`
  }
  if (route.status === 'unsupported')
    return html`<h1>Postcode outside coverage</h1>
      <p>We have no location match for this postcode.</p>`
  if (route.status === 'no-reviewed-plans')
    return html`<h1>No reviewed plans</h1>
      <p>${route.distributor} has no file here.</p>
      ${choice && action('network', 'Change network')}`
  return html`<h1>Regional file needed</h1>
    <p>Load it when connected.</p>`
}
function filters() {
  const q = query()

  return html`<form id="filters" autocomplete="off">
    <div class="grid">
      <label
        >Search plans<input
          type="search"
          id="search"
          value="${q.search}"
          placeholder="Name, retailer or ID"
      /></label>
      ${select(
        'usage',
        'Usage rates',
        { any: 'Any', timed: 'Time of use', single: 'Single rate' },
        q.usage,
      )}
      ${select('circuit', 'Controlled load', { unsure: 'Unsure', no: 'No', yes: 'Yes' }, q.circuit)}
      ${select(
        'sort',
        'Sort by',
        {
          retailer: 'Retailer A–Z',
          name: 'Plan name',
          annual: 'Annual cost',
          summer: 'Summer cost',
          winter: 'Winter cost',
        },
        q.sort,
      )}
    </div>
    <div class="tools">
      ${toggle('shortlistOnly', 'Shortlist only', q.shortlistOnly)}${toggle(
        'freeHoursOnly',
        'Free hours',
        q.freeHoursOnly,
      )}
      ${q.home.solar &&
      q.home.battery &&
      toggle('eveningBoostOnly', 'Evening sales', q.eveningBoostOnly)}
      ${q.home.battery && toggle('noVppOnly', 'No required VPP', q.noVppOnly)}
      <button class="primary">Apply filters</button>${action('all', 'All matches')}
    </div>
    <small
      >${q.noVppOnly && 'No required VPP also excludes plans requiring remote battery control. '}
      Controlled load means separately billed use like hot water. It cannot supply a battery.
      Mismatches remain visible for inspection. Yes holds whole-home comparisons.</small
    >
  </form>`
}
function retained(result: Result) {
  const c = result.comparison
  const others = c.filters.retained.filter((x) => !c.comparison.displayKeys.includes(x.key))
  if (!others.length) return ''
  return html`<h2>Saved outside filters</h2>
    ${others.map(({ key, status }) =>
      c.versions[key]
        ? row(key, result, query())
        : html`<p>${key} · ${words([status])} ${action('forget-' + key, 'Forget version')}</p>`,
    )}`
}
function homeLabel(c: Model) {
  const q = query()

  const h = c.assumptions
  return [
    h.postcode,
    h.solar ? h.solarKW + ' kW solar' + (q.home.solarKW ? '' : ' example') : 'No solar',
    h.battery ? h.usableKWh + ' kWh usable' + (q.home.usableKWh ? '' : ' example') : 'No battery',
  ].join(' · ')
}
function view(result: Result) {
  const q = query()

  const c = result.comparison
  const { displayKeys: keys, annualPick } = c.comparison
  const key = annualPick ?? keys.find((k) => c.versions[k]?.visible)
  const matches = keys.filter((k) => k !== q.current)
  return html`<div class="tools">
      <strong>${homeLabel(c)}</strong>${action('change', 'Change home')}${choice &&
      action('network', 'Change network')}
    </div>
    ${example && html`<p>Adelaide example home · 5000 ${action('back', 'Back to my home')}</p>`}
    <h1 id="heading" tabindex="-1">Compare routines</h1>
    <p>${result.distributor} · ${c.assumptions.zone} · Partial coverage</p>
    ${key &&
    html`<div class="lead">
      <strong>${annualPick ? 'Lowest indicative year' : 'Inspect'} · ${name(c, key)}</strong>
      <p>${lead(c.versions[key]!, c)}</p>
      ${annualPick &&
      c.comparison.leadingPair.status === 'indicative' &&
      c.comparison.leadingPair.close &&
      html`<p>
        Close to ${name(c, c.comparison.leadingPair.keys[1])} · check effort and seasonal
        differences.
      </p>`}
    </div>`}
    ${routine(q)}
    <p>
      Check eligibility, meter, limits and permissions with the retailer. Estimates use example
      demand. Negative costs are credits.
    </p>
    <div class="tools">
      ${action('edit', 'Edit assumptions')}${action('discounts', 'Discounts')}${action(
        'lookup',
        c.reference ? 'Change current plan' : 'Add my current plan',
      )}${action('compare', 'Side by side')}
    </div>
    ${filters()}
    ${q.home.solar &&
    html`<details id="yield">
      <summary>Solar generation assumptions</summary>
      <p>
        January to December, in kWh per installed kW per day ·
        ${c.assumptions.solarYield?.join(', ') ??
        'Unknown here. Enter a solar yield under assumptions.'}.
        Seasonal percentages adjust the local monthly means or your entered yield (up to 24
        kWh/kW/day). The shared inverter limits output.
      </p>
      <p>
        ${c.assumptions.solarCity
          ? c.assumptions.solarCity +
            ' timing uses average hourly sunlight from NASA POWER for each month, 2016–2025.'
          : 'Without a local hourly profile, a supplied yield uses example daytime hours.'}
        Solar covers use in the same hour.
        ${q.home.battery &&
        'Spare solar can charge the battery even after 4 pm for later use or an eligible sale.'}
        Remaining exports are subject to your limit. Your roof and weather can change the result.
      </p>
    </details>`}
    ${q.circuit === 'yes' &&
    html`<p class="warning">
      Separate circuit prices are missing. All figures below cover general use alone.
    </p>`}
    <h2 id="plans" tabindex="-1">${matches.length} alternatives</h2>
    ${!Object.keys(c.versions).length
      ? html`<p>No reviewed plans active here.</p>`
      : !matches.length && html`<p>No alternatives match. Clear filters or add a star.</p>`}
    ${pin(c, q)} ${keys.map((k) => row(k, result, q))}${retained(result)} ${settings(q)}
    ${charts(c, q)}${lookup(result)}
    <h2>Private files</h2>
    <p>
      Files include your answers and exact choices. Opening either file recalculates with the local
      catalogue. Prices in a result file are ignored. Only Enket version 1 JSON is supported.
    </p>
    <div class="tools">
      ${action('profile', 'Save profile')}${action('result', 'Save results')}${action(
        'load',
        'Open local file',
      )}
    </div>`
}
function render(response: Response) {
  const open = [...main.querySelectorAll('details[open]')].map((d) => d.id)
  const f = response.freshness,
    r = response.result
  main.removeAttribute('aria-busy')
  main.innerHTML = html`${warning && html`<p class="warning">${warning}</p>`}
    ${f.stale &&
    html`<p class="warning">Stale catalogue · verify current prices and availability.</p>`}
    ${r
      ? view(r)
      : html`${routeView(response)}${action('change', 'Change home')}${action(
          'example',
          'Try Adelaide example',
        )}`}
    <section class="meta">
      <h2>Catalogue &amp; privacy</h2>
      <p>
        Partial coverage · ${response.attribution.join(' · ')} · ${age(f.ageMs)}. Generated
        ${f.generatedAt}. Review by ${f.reviewAfter}.
      </p>
      <small>Edition ${response.sequence} · ${response.snapshot}</small>
      <p>
        Edits use this local copy. Refresh to check for withdrawals. A regional file request reveals
        the network to the host.
      </p>
      ${action('refresh', 'Refresh catalogue')}
    </section>`.value
  for (const id of open) if (byId(id)) byId(id).setAttribute('open', '')
  const el = byId(focus) ?? byId('plans') ?? byId('change')
  el.focus({ preventScroll: focus !== 'heading' })
  if (focus === 'heading') window.scrollTo(0, 0)
  else if (el.getBoundingClientRect().top < 0 || el.getBoundingClientRect().bottom > innerHeight)
    el.scrollIntoView({ block: 'center' })
  if (r) {
    point(r.comparison, 'summer')
    point(r.comparison, 'winter')
    const { annualPick: pick, displayKeys } = r.comparison.comparison
    const count = displayKeys.filter((k) => r.comparison.versions[k]?.visible).length
    status.textContent = `Updated. ${count} ${count === 1 ? 'plan matches' : 'plans match'}. ${pick ? 'Lowest indicative year ' + name(r.comparison, pick) : 'No comparable year'}.`
  } else status.textContent = 'Check location and catalogue.'
}
function applyFilters() {
  const updates = Object.fromEntries(
    Object.keys(clean)
      .concat('sort')
      .filter(byId)
      .map((k) => [k, field(k).type === 'checkbox' ? field(k).checked : field(k).value]),
  )
  active = request.parse({ ...query(), ...updates })
  send(false, 'plans')
}
function submit(id: string) {
  if (id === 'entry') {
    const before = last && query().home.postcode
    const size = field('usableKWh')
    if (
      !size.disabled &&
      (active?.home.reserveKWh ?? 0) > (size.value === '' ? 32 : size.valueAsNumber)
    ) {
      error.textContent = 'Capacity is below your reserve. Cancel and edit the reserve first.'
      size.focus()
      return
    }
    active = first(active)
    example = false
    if (before !== query().home.postcode) choice = undefined
    send(before !== query().home.postcode)
  } else if (id === 'manual') {
    const change = manual(query(), last!.result!)
    if (change) {
      active = change
      send(false, 'plans')
    }
  } else if (id === 'pair') {
    const a = field('left').value,
      b = field('right').value
    if (a === b) {
      error.textContent = 'Choose two different plans.'
      return
    }
    query().exportPair = [a, b]
    send(false, 'comparison')
  } else if (id === 'adjust') {
    active = adjusted(query())
    send()
  } else if (id === 'filters') applyFilters()
  else if (id.startsWith('reward-')) {
    const key = id.slice(7)
    query().rewardPercent[key] = field('frequency-' + key).valueAsNumber
    send(false, 'frequency-' + key)
  }
}
function toggleKey(keys: string[], key: string) {
  return keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]
}
function chooseNetwork(index: number) {
  const route = last?.route
  if (!route || !('networks' in route)) return
  const distributor = route.networks[index]!
  choice =
    'confirmArea' in route && route.confirmArea
      ? { distributor, confirmArea: route.confirmArea }
      : distributor
  send(true)
}
function localAction(id: string) {
  switch (id) {
    case 'network':
      choice = undefined
      send()
      break
    case 'load':
      input.click()
      break
    case 'profile':
    case 'result':
      if (latest) return true
      download(save(query(), choice, id === 'result' ? last : undefined), id)
      break
    case 'lookup':
      byId('dialog').outerHTML = lookup(last!.result!).value
      openBill(query(), last!.result!)
      find(last!.result!.comparison)
      ;(byId('dialog') as HTMLDialogElement).showModal()
      break
    case 'close':
      ;(byId('dialog') as HTMLDialogElement).close()
      break
    case 'compare':
      byId('comparison').focus()
      break
    case 'auto':
      query().exportPair = undefined
      send(false, 'comparison')
      break
    default:
      return false
  }
  return true
}
function click(id: string) {
  if (localAction(id)) return
  if (id === 'change') {
    if (latest) return
    start(true)
    return
  }
  if (id === 'cancel' && !last) {
    start()
    return
  }
  if (id === 'cancel' && last) {
    error.textContent = ''
    focus = 'heading'
    render(last)
    return
  }
  if (id === 'back' || id === 'example') return switchExample(id)
  if (id === 'refresh') {
    send(true)
    return
  }
  if (id === 'edit' || id === 'discounts') {
    byId('settings').setAttribute('open', '')
    byId(id === 'edit' ? 'heatingKW' : 'directDebit').focus()
    return
  }
  if (id === 'all') {
    Object.assign(query(), clean)
    send(false, 'plans')
    return
  }
  if (id === 'defaults') {
    const { postcode, battery, solar } = query().home
    active = request.parse({
      ...query(),
      home: { postcode, battery, solar },
      gridCharging: 'ask',
      storedSales: 'ask',
      retailerControl: 'ask',
      vpp: 'ask',
      payment: undefined,
      strategy: 'balanced',
      rewardPercent: {},
      saleSharePercent: undefined,
      closeThresholdAUD: 50,
    })
    send()
    return
  }
  savedAction(id)
}
function savedAction(id: string) {
  const q = query()

  const [op, key = ''] = id.split('-')
  if (op === 'network') {
    chooseNetwork(Number(key))
    return
  }
  if (op === 'star') q.starredKeys = toggleKey(q.starredKeys, key)
  else if (op === 'keep') q.keptKeys = toggleKey(q.keptKeys, key)
  else if (op === 'forget') {
    q.keptKeys = q.keptKeys.filter((k) => k !== key)
    q.starredKeys = q.starredKeys.filter((k) => k !== key)
  } else if (op === 'pin' || op === 'choose' || op === 'clear') {
    q.current = key || undefined
    q.manual = undefined
  } else return
  send(false, ['pin', 'choose', 'clear'].includes(op) ? 'plans' : id)
}
byId('reset').onclick = () => start()
main.onsubmit = (e) => {
  e.preventDefault()
  try {
    submit((e.target as HTMLFormElement).id)
  } catch {
    error.textContent =
      'Check the units and limits. The comparison still uses your previous settings.'
  }
}
main.oninput = (e) => {
  const id = (e.target as HTMLElement).id
  if (id === 'summer' || id === 'winter') point(last!.result!.comparison, id)
  if (['needle', 'method', 'retailer'].includes(id)) {
    find(last!.result!.comparison)
    if (!byId('found').querySelector('button'))
      openBill({ ...query(), manual: undefined, current: undefined }, last!.result!)
  }
}
main.onchange = (e) => {
  const el = e.target as HTMLInputElement
  if (el.type === 'radio') sizes()
  if (el.id === 'strategy') {
    active = request.parse({ ...query(), strategy: el.value, saleSharePercent: undefined })
    send(false, 'strategy')
  }
}
main.onclick = (e) => {
  const b = (e.target as HTMLElement).closest('button')
  if (b?.type === 'button') click(b.id)
}
start()

function switchExample(id: 'back' | 'example') {
  if (id === 'back') {
    const previousHome = previous
    active = previousHome?.home
    choice = previousHome?.choice
    previous = undefined
    example = false
    last = undefined
    start(Boolean(active))
    field('postcode').value = previousHome?.postcode ?? ''
    return
  }
  if (id === 'example') {
    if (!previous)
      previous = {
        home: active,
        choice,
        postcode: field('postcode')?.value ?? active?.home.postcode ?? '',
      }
    example = true
    choice = undefined
    active = request.parse({
      at: new Date().toISOString(),
      home: { postcode: '5000', solar: true, battery: true },
    })
    send(true)
    return
  }
}
