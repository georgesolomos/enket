import { it } from 'node:test'
import assert from 'node:assert/strict'
import type { Band } from '../../site/model.ts'
import { chargingSteps, winterCharging } from '../../site/ui/charging.ts'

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

it('uses only the expanded winter revision for a timer and withholds it on a block or held cost', () => {
  const shared = { ...free, tier: { firstKWh: 10, excessAUDPerKWh: '0.4', shared: true } }
  const winter = {
    netAUD: { status: 'indicative' as const, value: '2' },
    peakKWh: '0',
    freeHouseKWh: '7.5',
  }
  const row = {
    label: 'Shared',
    blocks: [],
    winter,
    timeline: [
      { period: 'summer', bands: [paid] },
      { period: 'winter', bands: [shared] },
    ],
  }
  const home = { solar: true, importLimitKW: 5 }
  const guidance = winterCharging(row, home)
  assert.equal(guidance?.title, 'Winter charging with Shared')
  assert.deepEqual(guidance?.steps, [
    { action: 'free-refill', from: '12:00', until: '15:00', kWh: '2.5' },
  ])
  assert.match(guidance?.allowance ?? '', /7.5\skWh of the shared 10\skWh.*5\skW/)
  assert.equal(winterCharging({ ...row, blocks: ['closed'] }, home), undefined)
  assert.equal(
    winterCharging(
      { ...row, winter: { ...winter, netAUD: { status: 'held', reasons: ['import-limit'] } } },
      home,
    ),
    undefined,
  )
  assert.equal(winterCharging({ ...row, timeline: [] }, home), undefined)
})
