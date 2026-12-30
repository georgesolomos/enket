import { it } from 'node:test'
import assert from 'node:assert/strict'
import type { Band } from '../../site/model.ts'
import { chargingSteps } from '../../site/ui/charging.ts'

const free: Band = {
  track: 'charge',
  action: 'free-refill',
  basis: 'routine',
  from: '12:00',
  until: '15:00',
  priceAUDPerKWh: '0',
  kWh: '2.5',
}
const paid: Band = {
  track: 'charge',
  action: 'paid-refill',
  basis: 'routine',
  from: '04:30',
  until: '06:00',
  priceAUDPerKWh: '0.25',
  kWh: '1.27',
}

it('keeps the chosen free refill first and takes both local windows from the worker', () => {
  assert.deepEqual(chargingSteps([paid, free]), [
    { action: 'free-refill', from: '12:00', until: '15:00', kWh: '2.5' },
    { action: 'paid-refill', from: '04:30', until: '06:00', kWh: '1.27' },
  ])
  assert.deepEqual(chargingSteps([{ ...paid, kWh: '0' }, free]), chargingSteps([free]))
})

it('does not turn a listing, alternative, missing amount or solar flow into a grid timer', () => {
  assert.deepEqual(
    chargingSteps([
      { ...free, basis: 'physical-only' },
      { ...free, basis: 'alternative' },
      { ...free, basis: 'component' },
      { ...paid, priceAUDPerKWh: null },
      { ...paid, kWh: null },
      { ...paid, kWh: '-1' },
      { ...free, track: 'buy' },
      { ...free, action: 'solar-for-house' },
    ]),
    [],
  )
})
it('joins adjacent portions of a refill split by a display boundary', () => {
  const first = { ...free, until: '13:45', kWh: '0.005' }
  const last = { ...free, from: '13:45', kWh: '2.495' }
  assert.deepEqual(chargingSteps([first, last]), chargingSteps([free]))
  assert.equal(chargingSteps([first, { ...last, from: '13:46' }]).length, 2)
})
