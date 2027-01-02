import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { reviewedSnapshots } from '../../src/ingest/candidate.ts'
import { publicationCommand } from '../../src/ingest/publish.ts'
import { read } from '../../src/ingest/store.ts'
import { browserBundle } from '../helpers/bundle.ts'
import { launchTestBrowser } from '../helpers/chromium.ts'
import { decimalNumber } from '../helpers/assertions.ts'
import { latest, staticPage, staticVisits, closeStaticPage } from './static-refresh.mjs'

const object = (sha) => '/v1/objects/' + sha
const at = '2026-12-29T04:00:00Z'
const town = { distributor: 'Horizon Power', confirmArea: 'Broome town supply' }
export const desktop = { viewport: { width: 1434, height: 844 } }
export const phone = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 3,
}

// Only the private command reads the joined store. Neither path changes a pointer.
export async function nationalObjects(joined) {
  const workspace = joined ? '.enket' : mkdtempSync(join(tmpdir(), 'enket-national-'))
  try {
    const snapshot = joined
      ? reviewedSnapshots.joined
      : await publicationCommand(workspace, ['build', 'national'])
    const { files } = await publicationCommand(workspace, ['validate', snapshot])
    assert.equal(files.length, joined ? 16 : 15)
    const responses = new Map([
      [latest, JSON.stringify({ schema: 'static-1', sequence: 1, snapshot, previous: null })],
    ])
    for (const id of [snapshot, ...files.map((f) => f.sha256)])
      responses.set(object(id), read(join(workspace, 'publication'), id).toString())
    return { responses, snapshot, files }
  } finally {
    if (!joined) rmSync(workspace, { recursive: true, force: true })
  }
}

function request(postcode, solar = true, battery = true) {
  return { at, home: { postcode, solar, battery } }
}

async function gaps(load, joined) {
  for (const code of ['0886', '0880', '7256', '0872', '9999'])
    assert.deepEqual(await load(code), { status: 'unsupported' })
  assert.deepEqual(await load('2250'), {
    status: 'choose-network',
    networks: ['Ausgrid', 'Endeavour'],
  })
  assert.equal((await load('2250', 'Energex')).status, 'network-mismatch')
  const networks = ['Essential Energy', 'Essential Energy Standard', 'Essential Energy Far West']
  assert.deepEqual(await load('2537'), { status: 'choose-network', networks })
  for (const distributor of [networks[0], networks[2]])
    assert.deepEqual(await load('2537', distributor), { status: 'no-reviewed-plans', distributor })
  assert.deepEqual(await load('6725'), {
    status: 'choose-network',
    networks: [town.distributor],
    confirmArea: town.confirmArea,
  })
  assert.equal((await load('6725', town.distributor)).status, 'choose-network')
  assert.equal((await load('6725', 'Western Power')).status, 'unsupported')
  if (!joined)
    assert.deepEqual(await load('5000'), {
      status: 'no-reviewed-plans',
      distributor: 'SA Power Networks',
    })
}

async function adelaide(visit, homes) {
  const [both, battery, solar, neither] = homes
  const find = (home, id) => Object.values(home.versions).find((v) => v.facts.planId === id)
  const solarMax = 'COV1117616MRE3@EME'
  const flat = 'OVO704473MRE26@EME'
  const current = find(both, 'GLO1127666MRE2@EME').facts.key
  const star = find(both, solarMax).facts.key
  assert.equal(both.quote, null)
  const pinned = (
    await visit({
      ...request('5000'),
      strategy: 'maximise-earnings',
      current,
      starredKeys: [star],
      shortlistOnly: true,
    })
  ).result.comparison
  assert.deepEqual(pinned.comparison.displayKeys, [current, star])
  assert.equal(decimalNumber(pinned.reference.savingsAUD[star]).toFixed(2), '294.38')
  const simple = (await visit({ ...request('5000', false, true), strategy: 'set-and-forget' }))
    .result.comparison
  for (const [home, id, winter] of [
    [battery, 'OVO704475MRE26@EME', '3.45'],
    [simple, flat, '5.13'],
  ]) {
    const row = find(home, id)
    assert.deepEqual(home.free4.keys, [row.facts.key])
    assert.equal(decimalNumber(row.winter.netAUD.value).toFixed(2), winter)
  }
  assert.equal(find(solar, flat).annualAUD.status, 'held')
  assert.deepEqual(solar.free4.keys, [])
  const direct = find(solar, solarMax)
  assert.equal(decimalNumber(direct.summer.directSolarKWh).toFixed(2), '52.34')
  assert.equal(decimalNumber(direct.winter.directSolarKWh).toFixed(2), '9.70')
  assert.equal(find(neither, flat).summer.freeHouseKWh, '4')
  assert.equal(find(neither, flat).winter.freeHouseKWh, '18.8')
  const stale = await visit({
    ...request('5000'),
    at: '2027-01-29T04:00:00Z',
    current,
    circuit: 'yes',
  })
  assert.equal(stale.freshness.stale, false)
  assert.equal(Object.keys(stale.result.sources).length, 90)
  assert.ok(Object.values(stale.result.sources).every((s) => !s.stale))
  assert.deepEqual(stale.result.comparison.reference, {
    key: current,
    status: 'held',
    reasons: ['controlled-load'],
  })
}

const routes = [
  ['2000', 'Ausgrid', 2],
  ['2250', 'Ausgrid', 2, 'Ausgrid'],
  ['2250', 'Endeavour', 1, 'Endeavour'],
  ['2537', 'Essential Energy Standard', 1, 'Essential Energy Standard'],
  ['2600', 'Evoenergy', 1],
  ['3075', 'AusNet Services (electricity)', 2],
  ['3000', 'Citipower', 1],
  ['3046', 'Jemena', 1],
  ['3220', 'Powercor', 1],
  ['3199', 'United Energy', 1],
  ['4000', 'Energex', 1],
  ['4870', 'Ergon', 1],
  ['7000', 'TasNetworks', 1],
  ['6000', 'Western Power', 2],
  ['6725', 'Horizon Power', 1, town],
  ['0800', 'Power and Water', 2],
]

async function checkRoute(visit, [code, network, count, choice]) {
  const homes = []
  for (const battery of [true, false]) {
    for (const solar of [true, false]) {
      const { result } = await visit(request(code, solar, battery), false, choice)
      assert.equal(result.distributor, network)
      const { comparison: c } = result
      assert.equal(c.reference, null)
      assert.equal(c.assumptions.solarKW, solar ? 10 : 0)
      assert.equal(c.assumptions.usableKWh, battery ? 32 : 0)
      assert.equal(c.assumptions.strategy, battery ? 'balanced' : null)
      assert.equal(Object.keys(c.versions).length, count)
      homes.push(c)
    }
  }
  if (code === '5000') return adelaide(visit, homes)
  const rows = Object.values(homes[0].versions)
  for (const row of rows) {
    assert.equal(row.facts.postcode, code)
    assert.equal(row.gridPermission, 'unknown')
    assert.equal(row.annualAUD.status, 'held')
  }
  const edit = {
    ...request(code, false, true),
    at: '2027-01-29T04:00:00Z',
    gridCharging: 'decline',
  }
  const { result } = await visit(edit, false, choice)
  assert.equal(result.freshness.stale, false)
  assert.ok(Object.values(result.sources).every((s) => !s.stale))
  if (homes[0].coverage === 'strategy') {
    assert.equal(rows[0].day.gridRefill.deliveredKWh, '5.415')
    assert.equal(Object.values(result.comparison.versions)[0].day.gridRefill, null)
    const later = await visit({ ...edit, at: '2027-02-01T00:00:00Z' }, false, choice)
    const retained = Object.values(later.result.comparison.versions)
    assert.equal(retained.length, count)
    for (const row of retained) {
      assert.equal(row.status, 'conditional')
      assert.deepEqual(row.day, result.comparison.versions[row.facts.key].day)
    }
  } else {
    const day = Object.values(homes[1].versions)[0].datedExamples.january
    assert.equal(day.charging.conditional.firstChargeKWh, '3.9')
    assert.equal(day.noonTimer.conditional.firstChargeKWh, '2.6')
    assert.equal(
      Object.values(result.comparison.versions)[0].datedExamples.june.charging.conditional
        .firstChargeKWh,
      '0',
    )
  }
}

export async function checkNational(
  browser,
  source,
  { joined = false, profiles = [desktop, phone], open = staticPage } = {},
) {
  const { responses, snapshot, files } = await nationalObjects(joined)
  const selected = joined ? [...routes, ['5000', 'SA Power Networks', 90]] : routes
  for (const options of profiles) {
    const { page, calls, setOffline } = await open(browser, source, responses, options)
    try {
      const visit = await staticVisits({ page, calls }, responses)
      const load = async (code, choice, network) => {
        const response = await visit(request(code), true, choice)
        assert.equal(response.snapshot, snapshot)
        assert.equal(response.coverage.networks, files.length)
        assert.ok(response.coverage.postcodes > 0)
        const expected = [latest, object(snapshot)]
        if (network) {
          const file = files.find((f) => f.distributor === network)
          assert.equal(response.result.sha256, file.sha256)
          expected.push(object(file.sha256))
        } else assert.equal(response.result, null)
        assert.deepEqual(calls.splice(0), expected)
        return response.route
      }
      await gaps(load, joined)
      for (const route of selected) {
        const [code, network, , choice] = route
        await load(code, choice, network)
        await setOffline(true)
        await checkRoute(visit, route)
        assert.deepEqual(calls, [])
        await setOffline(false)
      }
    } finally {
      await closeStaticPage(page)
    }
  }
  console.log(
    'Static national worker matched Node across',
    selected.length,
    'routes, all four homes, gaps and offline edits.',
  )
}

if (import.meta.main) {
  const { text } = await browserBundle('test/worker/region-worker.mjs')
  const browser = await launchTestBrowser()
  try {
    await checkNational(browser, text, { joined: true })
  } finally {
    await browser.close()
  }
}
