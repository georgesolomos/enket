import assert from 'node:assert/strict'
import { it } from 'node:test'
import { recurring } from '../fixtures/national.ts'
import { friendlyName, retailerName, tariffLabel, withRetailer } from '../../site/ui/names.ts'
import { matches } from '../../site/ui/lookup.ts'

it('displays retailer brands and spaces unfamiliar directory keys', () => {
  assert.deepEqual(
    ['agl', 'globird', 'nectr', 'origin', 'energyaustralia', 'ovo-energy', 'new-retailer'].map(
      retailerName,
    ),
    ['AGL', 'GloBird', 'Nectr', 'Origin', 'EnergyAustralia', 'OVO Energy', 'New Retailer'],
  )
})

it('removes only a separate trailing distributor for the chosen supply', () => {
  const distributor = 'AusNet Services (electricity)'
  const title = 'Sample Saver (Flexible Rate With CL)'
  for (const separator of [' ', '-', ' - ', ' – ']) {
    assert.equal(friendlyName({ name: title + separator + distributor, distributor }), title)
  }
  for (const name of [
    distributor,
    'My' + distributor,
    title + ' Powercor',
    title + ' - join before October 2026',
    title + ' ' + distributor + ' With CL',
  ]) {
    assert.equal(friendlyName({ name, distributor }), name)
  }
})

it('omits the edition month without dropping tariff hours or the original name', () => {
  const facts = { name: 'Flex 1600-2000 - Ausgrid - October 2026', distributor: 'Ausgrid' }
  assert.equal(friendlyName(facts), 'Flex 1600-2000')
  assert.equal(facts.name, 'Flex 1600-2000 - Ausgrid - October 2026')
})

it('finds both the bill name and the displayed name without changing the record', () => {
  const label = 'Sample  Saver (Flat Rate )-Example Network'
  const row = {
    label,
    facts: { endpoint: 'sample', planId: 'S-1', name: label, distributor: 'Example Network' },
  }
  const display = friendlyName(row.facts)
  assert.equal(display, 'Sample Saver (Flat Rate)')
  for (const query of [display, label, 'Example Network'])
    assert.deepEqual(matches([row], 'sample', 'name', query), [row])
  assert.equal(row.facts.name, label)
})

it('puts the retailer first unless the title starts with its brand', () => {
  assert.equal(
    withRetailer('Freedom Switched On 2.3!', 'flipped'),
    'Flipped · Freedom Switched On 2.3!',
  )
  assert.equal(
    withRetailer('SolarMax SA Residential TOU', 'covau'),
    'CovaU · SolarMax SA Residential TOU',
  )
  assert.equal(withRetailer('4Free', 'flow-power'), 'Flow Power · 4Free')
  assert.equal(
    withRetailer('Battery Evening Export TOU', 'nectr'),
    'Nectr · Battery Evening Export TOU',
  )
  assert.equal(withRetailer('AGL Battery Rewards', 'agl'), 'AGL Battery Rewards')
  assert.equal(withRetailer('SA - ENGIE Saver', 'engie'), 'ENGIE · SA - ENGIE Saver')
  assert.equal(withRetailer('OVO EV', 'ovo-energy'), 'OVO EV')
  assert.equal(withRetailer('Go with Flow', 'flow-power'), 'Flow Power · Go with Flow')
  assert.equal(withRetailer('FLOW-Saver', 'flow-power'), 'FLOW-Saver')
  assert.equal(withRetailer('Redwood', 'red-energy'), 'Red Energy · Redwood')
  assert.equal(withRetailer('Overflow', 'flow-power'), 'Flow Power · Overflow')
})

it('labels estimated seasonal hours without inferring a listed tariff from one day', () => {
  const period = {
    days: 'daily' as const,
    from: '15:00',
    until: '21:00',
    season: { from: '06-01', through: '08-31' },
  }
  function quote(price: string | null, hours = period) {
    return {
      ...recurring(),
      planId: 'owner-example',
      offerType: 'manual' as const,
      schedule: {
        clock: 'LOCAL' as const,
        buy: { default: '0.2', periods: [{ ...hours, price }] },
        sell: { default: null, periods: [] },
      },
    }
  }
  assert.equal(tariffLabel(quote('0.4')), 'Time of use (estimate)')
  assert.equal(tariffLabel(quote('0.20')), undefined)
  assert.equal(tariffLabel(quote(null)), undefined)
  assert.equal(tariffLabel(quote('0.4', { ...period, from: '00:00', until: '24:00' })), undefined)
  assert.equal(tariffLabel({ ...quote('0.4'), offerType: 'MARKET' }), undefined)
})
