import assert from 'node:assert/strict'
import { it } from 'node:test'
import { saveHome, forgetHome, readSaved, resumedSettings } from '../../site/remember.ts'
import { initialSettings } from '../../site/comparison.ts'

const home = { postcode: '5000', solar: true, battery: true }
function device() {
  let value: string | null = null
  return {
    getItem: () => value,
    setItem: (_key: string, raw: string) => {
      value = raw
    },
    removeItem: () => {
      value = null
    },
  }
}
it('retains only explicit choices and recalculates without eligibility, consent, or results', () => {
  const storage = device()
  const settings = initialSettings()
  settings.starred = ['a'.repeat(64)]
  settings.hiddenRetailers = ['other']
  settings.current = {
    name: 'Rates',
    postcode: '5000',
    distributor: 'Local',
    supplyAUD: '1',
    usageAUDPerKWh: '0.3',
    directAUDPerKWh: '0.02',
  }
  settings.includeOffers.ev = true
  settings.preferences.share = 100
  settings.system.exportLimitKW = 0
  saveHome(storage, home, 'Local', settings)
  const record = readSaved(storage)!
  assert.deepEqual(Object.keys(record).sort(), [
    'circuit',
    'hiddenRetailers',
    'home',
    'manual',
    'network',
    'starred',
    'system',
    'version',
  ])
  const restored = resumedSettings(initialSettings(), record)
  assert.deepEqual(restored.current, settings.current)
  assert.deepEqual(restored.starred, settings.starred)
  assert.deepEqual(restored.hiddenRetailers, ['other'])
  assert.equal(restored.includeOffers.ev, false)
  assert.equal(restored.preferences.share, 50)
  assert.equal(restored.system.exportLimitKW, 0)
  forgetHome(storage)
  assert.equal(readSaved(storage), undefined)
})
it('never claims success for blocked, full, corrupt, incompatible, or silently dropped storage', () => {
  const storage = device()
  const fail = () => {
    throw Error('Unavailable')
  }
  assert.throws(() => readSaved({ ...storage, getItem: fail }))
  for (const setItem of [fail, () => {}])
    assert.throws(() => saveHome({ ...storage, setItem }, home, 'Local', initialSettings()))
  for (const raw of ['{', '{"version":2}', '{}']) {
    storage.setItem('', raw)
    assert.throws(() => readSaved(storage))
  }
  assert.throws(() => forgetHome({ ...storage, removeItem: () => {} }))
})
