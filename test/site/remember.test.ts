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
it('retains household answers and recalculates without consent or results', () => {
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
  settings.includeOffers = { seniors: true, ev: true }
  settings.preferences = { routine: 'custom', grid: 'never', share: 100 }
  settings.usage.winterDailyKWh = 22
  settings.filters.noVppOnly = true
  settings.rates = 'timed'
  settings.payment.directDebit = false
  settings.order.descending = true
  settings.system.exportLimitKW = 0
  saveHome(storage, home, 'Local', settings)
  const record = readSaved(storage)!
  assert.deepEqual(Object.keys(record).sort(), [
    'circuit',
    'comparison',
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
  assert.deepEqual(restored.includeOffers, { seniors: true, ev: true })
  assert.deepEqual(restored.preferences, settings.preferences)
  assert.deepEqual(restored.usage, settings.usage)
  assert.deepEqual(restored.filters, settings.filters)
  assert.deepEqual(restored.payment, settings.payment)
  assert.deepEqual(restored.order, settings.order)
  assert.equal(restored.rates, 'timed')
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

it('restores an exact reference and reads earlier homes without comparison settings', () => {
  const storage = device()
  const settings = initialSettings()
  settings.current = 'b'.repeat(64)
  settings.starred = [settings.current]
  const saved = saveHome(storage, home, 'Local', settings)
  assert.equal(resumedSettings(initialSettings(), readSaved(storage)!).current, settings.current)
  delete saved.comparison
  delete saved.reference
  storage.setItem('', JSON.stringify(saved))
  const restored = resumedSettings(initialSettings(), readSaved(storage)!)
  assert.deepEqual(restored.starred, settings.starred)
  assert.equal(restored.current, null)
  assert.deepEqual(restored.preferences, settings.preferences)
})

it('keeps inactive custom controls separate from the preset and defaults missing answers to no', () => {
  const storage = device()
  const settings = initialSettings()
  settings.preferences.custom = { grid: 'never', share: 27 }
  const saved = saveHome(storage, home, 'Local', settings)
  const older = JSON.parse(JSON.stringify(saved))
  delete older.comparison.includeOffers
  storage.setItem('', JSON.stringify(older))
  const restored = resumedSettings(initialSettings(), readSaved(storage)!)
  assert.deepEqual(restored.includeOffers, { seniors: false, ev: false })
  assert.deepEqual(restored.preferences, {
    routine: 'balanced',
    grid: 'worthwhile',
    share: 50,
    custom: { grid: 'never', share: 27 },
  })
  older.comparison.includeOffers = { seniors: 'yes', ev: true }
  storage.setItem('', JSON.stringify(older))
  assert.throws(() => readSaved(storage))
})
