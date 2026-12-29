import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  adjusted,
  flowSale,
  four4free,
  linkedSale,
  seasonalTimer,
  subscription,
  zerohero,
} from './terms.ts'
import { createCatalogue } from '../../test/fixtures/catalogue.ts'
import { flowEV, flowSaleOffer, saleFixtures } from '../../test/fixtures/offers/flow.ts'
import { four4free as four } from '../../test/fixtures/offers/four4free.ts'
import { zerohero as hero } from '../../test/fixtures/offers/zerohero.ts'
import { linkedFixtures, linkedOffer } from '../../test/fixtures/offers/linked.ts'
import { seasonalStanding } from '../../test/fixtures/offers/timer.ts'
import { subscriptionOffer } from '../../test/fixtures/offers/subscription.ts'
import { catalogue } from './catalogue.ts'

describe('Supported terms independently of the release digest', () => {
  it('allows changed payment percentages only up to the whole gross charge', () => {
    const v = four4free.parse(createCatalogue(four()).versions[0])
    const payment = { ...v.payment, onTimePercent: 98 }
    assert.equal(four4free.parse({ ...v, payment }).payment.onTimePercent, 98)
    assert.ok(four4free.safeParse({ ...v, payment: { ...payment, onTimePercent: 99 } }).success)
    assert.throws(() => four4free.parse({ ...v, payment: { ...payment, onTimePercent: 100 } }))
  })
  it('accepts a revised reward without changing the fixed pilot or treating a zero as a reward', () => {
    const c = createCatalogue(hero())
    const v = zerohero.parse(c.versions[0])
    const change = (audPerDay: string) => ({ ...v, lowImport: { ...v.lowImport, audPerDay } })
    assert.equal(zerohero.parse(change('1.50')).lowImport?.audPerDay, '1.50')
    assert.throws(() => zerohero.parse(change('0')))
    assert.throws(() => catalogue.parse({ ...c, versions: [change('1.50')] }))
  })
  it('keeps EV Happy Hour closed to new customers and separate from the four-hour product', () => {
    const v = adjusted.parse(createCatalogue(flowEV('single')).versions[0])
    assert.throws(() => adjusted.parse({ ...v, requires: v.requires.slice(0, -1) }))
    assert.throws(() => adjusted.parse({ ...v, family: 'flow-4free' }))
  })
  it('binds EV sale access and daily tiers to the product', () => {
    const v = flowSale.parse(createCatalogue(flowSaleOffer(saleFixtures[2])).versions[0])
    assert.throws(() => flowSale.parse({ ...v, requires: [] }))
    assert.throws(() => flowSale.parse({ ...v, retailer: { ...v.retailer, tailPeriod: 'P1Y' } }))
  })
  it('rejects trial access without a deadline or with one after the offer', () => {
    const v = flowSale.parse(createCatalogue(flowSaleOffer(saleFixtures[4])).versions[0])
    for (const joinBy of [null, '2027-08-01']) assert.throws(() => flowSale.parse({ ...v, joinBy }))
  })
  it('rejects a credit which misses the linked sale date', () => {
    const v = linkedSale.parse(createCatalogue(linkedOffer(linkedFixtures[0])).versions[0])
    const change = (through: string) => ({
      ...v,
      retailer: { ...v.retailer, applies: { from: '2027-01-01', through } },
    })
    assert.ok(linkedSale.safeParse(change('2027-06-12')).success)
    assert.throws(() => linkedSale.parse(change('2027-06-11')))
  })
  it('does not present agreeing prices as two disputed alternatives', () => {
    const v = linkedSale.parse(createCatalogue(linkedOffer(linkedFixtures[3])).versions[0])
    assert.throws(() =>
      linkedSale.parse({ ...v, retailer: { ...v.retailer, listedOutsideAUDPerKWh: '0.030' } }),
    )
  })
  it('rejects a controlled timer or subscription with no separate blocks', () => {
    const timer = createCatalogue(seasonalStanding()).versions[0]
    const managed = createCatalogue(subscriptionOffer()).versions[0]
    assert.throws(() => seasonalTimer.parse({ ...timer, controlledLoad: true }))
    assert.throws(() => subscription.parse({ ...managed, controlledLoad: true }))
  })
})
