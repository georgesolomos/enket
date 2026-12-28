import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ZodError } from 'zod'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import {
  archivedInputs,
  studyDatedInputs,
  studySubscriptionInputs,
} from '../../fixtures/archived.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { subscriptionOffer } from '../../fixtures/offers/subscription.ts'
import { zerohero } from '../../fixtures/offers/zerohero.ts'

const reason = 'monthly-allowance-and-retailer-control'
function unsupported(row: ReturnType<typeof compareHome>['versions'][string]) {
  assert.ok('status' in row)
  assert.equal(row.status, 'unsupported')
  assert.equal(row.reason, reason)
  return row
}

describe('ENGIE Battery Set & Forget Extra', () => {
  it('keeps both monthly subscriptions visible without scheduling the three zero bands', () => {
    const catalogue = buildCatalogue(at, studySubscriptionInputs(), [])
    const result = compareHome(catalogue, createRequest({ strategy: 'set-and-forget' }))
    assert.equal(result.coverage, 'pilot')
    assert.equal(result.assumptions.localHours, false)
    assert.deepEqual(result.free4, { period: 'review', keys: [] })
    const rows = Object.values(result.versions).map(unsupported)
    assert.deepEqual(
      rows.map(({ facts, checks }) => [
        facts.planId,
        facts.controlledLoad,
        facts.timedControlledLoadBlocks,
        checks.includes('controlled-load'),
      ]),
      [
        ['ENG1230062MRE1@EME', false, 0, false],
        ['ENG1230061MRE1@EME', true, 3, true],
      ],
    )
    for (const row of rows) {
      const { facts } = row
      assert.equal(facts.listedClock, 'AEST')
      assert.equal(facts.listedZeroBands, 3)
      assert.deepEqual(facts.subscription, {
        feePeriod: 'weekly',
        gridAllowance: 'monthly',
        includesVppCharging: true,
        carryForward: 'until-anniversary',
        fairUseBufferPercent: 20,
      })
      assert.deepEqual(facts.vpp, {
        participation: 'required',
        retailerControl: 'required',
        retailerActions: ['grid-charge', 'pause', 'export'],
        backupReserve: 'confirm-for-system',
        selfScheduling: false,
      })
      assert.deepEqual(row.ownerQuestions, [
        'vpp',
        'retailerControl',
        'gridCharging',
        'storedSales',
      ])
      assert.deepEqual(row.ownerConflicts, [])
      assert.equal(facts.purchases, null)
      assert.ok(!('freeWindow' in facts))
      assert.ok(!('datedExamples' in row))
      const netAUD = { status: 'held', reasons: [reason] }
      assert.deepEqual(row.summer, { netAUD })
      assert.deepEqual(row.winter, { netAUD })
      assert.deepEqual(row.annualAUD, netAUD)
    }
    assert.doesNotMatch(
      JSON.stringify([catalogue, result]),
      /subscriptionSha256|Continuous internet|eligibility":\[/,
    )
  })

  it('leaves access, permissions, the balance and reserve open even when willing', () => {
    const result = compareHome(
      createCatalogue(subscriptionOffer()),
      createRequest({
        home: { solarKW: 10, usableKWh: 32, inverterKW: 12 },
        strategy: 'maximise-earnings',
        vpp: 'allow',
        retailerControl: 'allow',
        gridCharging: 'allow',
        storedSales: 'allow',
      }),
    )
    const row = unsupported(Object.values(result.versions)[0]!)
    assert.deepEqual(row.ownerQuestions, [])
    assert.deepEqual(row.ownerConflicts, [])
    assert.equal(row.eligibility, 'needs-confirmation')
    assert.equal(row.gridPermission, 'unknown')
    assert.equal(row.storedExportPermission, 'unknown')
    assert.equal(row.vppRegistration, 'unknown')
    assert.equal(row.retailerControlPermission, 'unknown')
    assert.equal(row.annualAUD.status, 'held')
    for (const check of [
      'smart-meter',
      'inverter-range-conflict',
      'battery-compatibility',
      'connectivity',
      'export-capability',
      'backup-reserve',
      'subscription-level',
      'monthly-allowance',
      'opening-balance',
      'carry-forward',
      'anniversary-reset',
      'retailer-dispatch',
    ])
      assert.ok(row.checks.includes(check), check)
  })

  for (const choice of ['vpp', 'retailerControl', 'gridCharging', 'storedSales'] as const) {
    it('flags a veto on ' + choice + ' separately from equipment eligibility', () => {
      const result = compareHome(
        createCatalogue(subscriptionOffer()),
        createRequest({ [choice]: 'decline' }),
      )
      const row = unsupported(Object.values(result.versions)[0]!)
      assert.deepEqual(row.ownerConflicts, [choice])
      assert.ok(!row.ownerQuestions.includes(choice))
      assert.equal(row.eligibility, 'needs-confirmation')
      assert.deepEqual(row.exclusions, [])
    })
  }

  for (const [solar, battery, missing] of [
    [false, true, ['requires-solar']],
    [true, false, ['requires-battery']],
    [false, false, ['requires-solar', 'requires-battery']],
  ] as const) {
    it('preserves both vetoes alongside ' + missing.join(' and '), () => {
      const result = compareHome(
        createCatalogue(subscriptionOffer()),
        createRequest({
          home: { solar, battery, solarKW: 10, usableKWh: 32 },
          vpp: 'decline',
          retailerControl: 'decline',
        }),
      )
      const row = unsupported(Object.values(result.versions)[0]!)
      assert.equal(row.eligibility, 'excluded')
      assert.deepEqual(row.exclusions, missing)
      assert.deepEqual(row.ownerConflicts, ['vpp', 'retailerControl'])
    })
  }

  it('keeps unsupported offers out of picks without disturbing independent offers or the quote', () => {
    const others = [...archivedInputs(), ...studyDatedInputs()]
    const request = createRequest({ vpp: 'decline', retailerControl: 'decline' })
    const prior = compareHome(buildCatalogue(at, others, [], aglRewards()), request)
    const mixed = buildCatalogue(at, [...studySubscriptionInputs(), ...others], [], aglRewards())
    const result = compareHome(mixed, request)
    assert.equal(Object.keys(result.versions).length, others.length + 2)
    for (const [key, row] of Object.entries(prior.versions))
      assert.deepEqual(result.versions[key], row)
    assert.deepEqual(result.free4, prior.free4)
    assert.deepEqual(result.quote, prior.quote)
  })

  it('separates unsupported calculation from postcode coverage and availability', () => {
    const catalogue = createCatalogue(subscriptionOffer())
    const outside = compareHome(catalogue, createRequest({ home: { postcode: '5001' } }))
    assert.equal(outside.coverage, 'unsupported')
    assert.deepEqual(outside.versions, {})
    assert.deepEqual(
      compareHome(catalogue, createRequest({ at: '2026-12-15T23:59:59.999Z' })).versions,
      {},
    )
    const start = compareHome(catalogue, createRequest({ at: '2026-12-16T00:00:00.000Z' }))
    assert.equal(Object.keys(start.versions).length, 1)
  })
})

describe('Subscription evidence and release integrity', () => {
  it('requires an independent review even when the ID, hours and zero rates still match', () => {
    const offer = subscriptionOffer()
    offer.electricityContract.eligibility[2]!.description = 'Existing members only.'
    assert.throws(() => createCatalogue(zerohero(), offer), /Unreviewed subscription evidence/)
    const noReview = subscriptionOffer()
    delete noReview.selection.subscriptionSha256
    assert.throws(() => createCatalogue(noReview), /Unreviewed subscription evidence/)
  })

  it('rejects independent charging assumptions and review pins attached to the wrong product', () => {
    const offer = subscriptionOffer()
    offer.selection.fairUseExampleKWh = 24
    assert.throws(() => createCatalogue(offer), /Unexpected subscription assumptions/)
    const other = zerohero()
    other.selection.subscriptionSha256 = offer.selection.subscriptionSha256!
    assert.throws(() => createCatalogue(other), /Unexpected subscription review/)
  })

  it('rejects a gap in the overnight band even with a new review', () => {
    const offer = subscriptionOffer()
    offer.electricityContract.tariffPeriod[0]!.timeOfUseRates[0]!.timeOfUse[1]!.endTime = '00:58'
    const sample = input(offer)
    sample.selection.subscriptionSha256 = sample.capture.sha256
    assert.throws(
      () => buildCatalogue(at, [sample], []),
      /Unreviewed subscription requirements or schedule/,
    )
  })

  it('rejects the whole release for altered terms, crossed revisions or an injected refill', () => {
    const catalogue = createCatalogue(subscriptionOffer(), zerohero())
    const [v, other] = catalogue.versions
    assert.ok(v && other && v.family === 'managed-subscription')
    const reject = (changes: object) =>
      assert.throws(
        () =>
          compareHome({ ...catalogue, versions: [other, { ...v, ...changes }] }, createRequest()),
        ZodError,
      )
    reject({ planId: 'ENG1230061MRE1@EME' })
    reject({ controlledLoad: true, timedControlledLoadBlocks: 3 })
    reject({ effectiveTo: '2027-01-01T00:00:00Z' })
    reject({ offerType: 'STANDING' })
    reject({ listedZeroBands: 2 })
    reject({ meterTypes: ['Type 4'] })
    reject({ vpp: { ...v.vpp, backupReserve: 2 } })
    reject({ vpp: { ...v.vpp, participation: 'optional' } })
    reject({ vpp: { ...v.vpp, retailerControl: 'optional' } })
    reject({ subscription: { ...v.subscription, includesVppCharging: false } })
    reject({ freeWindow: { from: '00:00', until: '24:00' } })
    reject({ purchases: other.purchases })
  })

  it('rejects a subscription disguised as an otherwise valid recurring offer', () => {
    const catalogue = createCatalogue(zerohero())
    const v = catalogue.versions[0]!
    assert.equal(v.family, 'zerohero')
    assert.throws(
      () =>
        compareHome(
          {
            ...catalogue,
            versions: [
              {
                ...v,
                endpoint: 'engie',
                planId: 'ENG1230062MRE1@EME',
                lastUpdated: '2026-12-16T00:54:55.424Z',
              },
            ],
          },
          createRequest(),
        ),
      ZodError,
    )
  })
})
