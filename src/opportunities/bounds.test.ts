import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Profile } from '../profile.ts'
import { chargeBound, exportBound, permission } from './bounds.ts'

const site: Profile['site'] = {
  postcode: '5000',
  timeZone: 'Australia/Adelaide',
  solarPeakW: 10000,
  totalInverterW: 5000,
  importLimitW: 6000,
  exportLimitW: 5000,
}
const battery = {
  usableWh: 32000,
  reserveWh: 2000,
  maxChargeW: 5000,
  maxDischargeW: 5000,
  chargeEfficiency: 0.95,
  dischargeEfficiency: 0.95,
  gridChargingEnabled: true,
  exportEnabled: true,
}

describe('Permission for a proposed battery action', () => {
  const home: Profile = { format: 'enket.profile', version: 1, site, battery, priorities: [] }
  const owner: Profile = {
    ...home,
    operatingPreferences: {
      willingness: ['scheduled'],
      gridCharging: 'allow',
      batteryExport: 'decline',
      retailerControl: 'decline',
    },
  }
  const scheduled = { operation: 'scheduled', permitted: true } as const

  it('needs independent confirmation of owner, contract and mode even on enabled equipment', () => {
    assert.deepEqual(permission(home, 'gridCharging', { operation: null, permitted: null }), {
      status: 'needs-confirmation',
      reasons: [
        'Confirm owner consent for gridCharging',
        'Confirm operating mode',
        'Confirm contract permission for gridCharging',
      ],
    })
    assert.deepEqual(permission(owner, 'gridCharging', { ...scheduled, permitted: null }), {
      status: 'needs-confirmation',
      reasons: ['Confirm contract permission for gridCharging'],
    })
  })

  it('distinguishes a veto from an unresolved term and keeps charging separate from export', () => {
    assert.equal(permission(owner, 'gridCharging', scheduled), null)
    assert.deepEqual(permission(owner, 'batteryExport', { operation: null, permitted: null }), {
      status: 'unavailable',
      reasons: ['Owner declines batteryExport'],
    })
    assert.equal(
      permission(home, 'batteryExport', { ...scheduled, permitted: false })?.status,
      'unavailable',
    )
    assert.equal(
      permission(owner, 'gridCharging', { ...scheduled, operation: 'manual' })?.status,
      'unavailable',
    )
  })
})

describe('Charging after house imports', () => {
  const state = { startWh: 2000, inverterAvailableW: 5000, houseImportW: 1000 }
  for (const [binding, source, storage, window, wh] of [
    ['connection', { ...site, importLimitW: 2000 }, battery, state, 3000],
    ['inverter', site, battery, { ...state, inverterAvailableW: 700 }, 2100],
    ['charger', site, { ...battery, maxChargeW: 1000 }, state, 3000],
    ['headroom', site, battery, { ...state, startWh: 32000 }, 0],
    ['connection', site, battery, { ...state, houseImportW: 6000 }, 0],
  ] as const) {
    it(`limits three hours to ${wh} Wh at the ${binding}`, () => {
      const result = chargeBound(source, storage, window, 'uncapped', 180)
      assert.equal(result.status, 'bounded')
      assert.equal(result.wh, wh)
      assert.deepEqual(result.binding, [binding])
    })
  }

  it('keeps zero, absent and uncapped allowances distinct', () => {
    assert.deepEqual(chargeBound(site, battery, state, null, 180), {
      status: 'needs-confirmation',
      reasons: ['Confirm dailyWh'],
    })
    const zero = chargeBound(site, battery, state, 0, 180)
    assert.equal(zero.status, 'bounded')
    assert.equal(zero.wh, 0)
    const open = chargeBound(site, battery, state, 'uncapped', 180)
    assert.equal(open.status, 'bounded')
    assert.equal(open.wh, 15000)
    assert.deepEqual(open.binding, ['charger', 'inverter', 'connection'])
  })

  it('accounts for a fractional Wh of household use before flooring the remaining allowance', () => {
    const r = chargeBound(site, battery, { ...state, houseImportW: 1 }, 1001, 30)
    assert.equal(r.status, 'bounded')
    assert.equal(r.wh, 1000)
    assert.equal(r.storedWh, 950)
    assert.equal(r.deliverableWh, 902)
  })

  it('restores reserve before new charge can serve later loads', () => {
    const r = chargeBound(
      site,
      battery,
      { ...state, startWh: 0, inverterAvailableW: 500 },
      'uncapped',
      180,
    )
    assert.equal(r.status, 'bounded')
    assert.equal(r.storedWh, 1425)
    assert.equal(r.deliverableWh, 0)
  })

  it('fits exactly one input kWh into 950 Wh of headroom', () => {
    const r = chargeBound(site, battery, { ...state, startWh: 31050 }, 'uncapped', 180)
    assert.equal(r.status, 'bounded')
    assert.deepEqual(r.binding, ['headroom'])
    assert.equal(r.wh, 1000)
    assert.equal(r.storedWh, 950)
    assert.equal(r.deliverableWh, 902)
  })
})

describe('Battery exports after demand or existing solar', () => {
  const state = { startWh: 13500, inverterAvailableW: 5000, netLoadW: 500 }
  for (const [binding, source, storage, window, cap, wh] of [
    ['aboveReserve', site, battery, { ...state, startWh: 2000 }, 30000, 0],
    ['inverter', site, battery, { ...state, inverterAvailableW: 1500 }, 30000, 4000],
    ['discharge', site, { ...battery, maxDischargeW: 2000 }, state, 30000, 6000],
    [
      'connection',
      { ...site, exportLimitW: 1500 },
      battery,
      { ...state, netLoadW: -1000 },
      30000,
      2000,
    ],
    [
      'inverter',
      { ...site, totalInverterW: 1500 },
      battery,
      { ...state, netLoadW: -1000 },
      30000,
      2000,
    ],
    ['allowance', site, battery, { ...state, netLoadW: -1000 }, 5000, 1000],
    ['allowance', site, battery, { ...state, netLoadW: -2000 }, 5000, 0],
    ['connection', { ...site, exportLimitW: 0 }, battery, state, 30000, 0],
  ] as const) {
    it(`limits four hours to ${wh} Wh at the ${binding}`, () => {
      const result = exportBound(source, storage, window, cap, 240)
      assert.equal(result.status, 'bounded')
      assert.equal(result.wh, wh)
      assert.deepEqual(result.binding, [binding])
    })
  }
})
