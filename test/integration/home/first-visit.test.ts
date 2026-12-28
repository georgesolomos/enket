import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import {
  archivedInputs,
  studyDatedInputs,
  studySubscriptionInputs,
} from '../../fixtures/archived.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { createCorrection } from '../../fixtures/pilot.ts'
import { assertNear, decimalNumber } from '../../helpers/assertions.ts'
import { versionFor } from '../../helpers/comparison.ts'

function mixedCatalogue() {
  return buildCatalogue(
    at,
    [...archivedInputs(), ...studyDatedInputs(), ...studySubscriptionInputs()],
    [createCorrection()],
    aglRewards(),
  )
}

describe('First visit with the test credit correction and supplementary quote', () => {
  // With both systems, the battery needs 12 / 0.95² kWh of input less 3.9 kWh of solar.
  // Without solar, 4.7 kW of heating leaves 1.3 kW for three hours.
  for (const [name, solar, battery, pick, refill, quoteHolds] of [
    ['both systems', true, true, 'OVO704475MRE26@EME', '9.396398891967', []],
    ['battery only', false, true, 'OVO704475MRE26@EME', '3.9', ['access-without-solar']],
    ['solar only', true, false, 'OVO704473MRE26@EME', '0', ['requires-battery']],
    [
      'neither system',
      false,
      false,
      'OVO704473MRE26@EME',
      '0',
      ['requires-battery', 'access-without-solar'],
    ],
  ] as const) {
    it(name + ' · Free 4 choice stays separate from quote access and disputed charging', () => {
      const result = compareHome(mixedCatalogue(), createRequest({ home: { solar, battery } }))

      assert.equal(result.lookup, null)
      assert.equal(result.reference, null)
      assert.equal(result.assumptions.solarKW, solar ? 10 : 0)
      assert.equal(result.assumptions.usableKWh, battery ? 32 : 0)
      assert.equal(result.assumptions.strategy, battery ? 'balanced' : null)
      assert.equal(result.assumptions.conditionalStoredSales, solar && battery)
      assert.equal(result.free4.period, 'annual')
      assert.deepEqual(
        result.free4.keys.map((key) => result.versions[key]!.facts.planId),
        [pick],
      )
      const quote = result.quote?.annualAUD
      if (quoteHolds.length) assert.deepEqual(quote, { status: 'held', reasons: quoteHolds })
      else assert.equal(quote?.status, 'indicative')

      const charging = (planId: string) => {
        const matches = Object.values(result.versions).filter((v) => v.facts.planId === planId)
        assert.equal(matches.length, 1, planId)
        const [row] = matches
        assert.ok(row && 'datedExamples' in row && row.exampleKind === 'charging')
        return row
      }
      const standing = charging('OVO1110158SRE3@EME')
      assert.ok(standing.checks.includes('missing-excess-price'))
      const ovo = standing.datedExamples.saturday
      assert.equal(ovo.status, 'indicative')
      assert.equal(ovo.firstChargeKWh, refill)
      assert.equal(ovo.permission, 'unknown')
      const disputed = charging('GLO1176090MRE3@EME').datedExamples.saturday
      assert.equal(disputed.status, 'held')
      assert.equal(disputed.reason, 'conflicting-hours')
      assert.ok(!('firstChargeKWh' in disputed))
    })
  }
})

describe('First-visit plans and versions', () => {
  // Counts include controlled circuits. Annual holds below apply to the version shown first.
  const common = { free4: 4, four4free: 2, solarmax: 1, dodo: 2 }
  const batteryPlans = { ...common, origin: 3, 'agl-rewards': 1 }
  for (const [name, solar, battery, expected, held] of [
    [
      'both systems',
      true,
      true,
      { ...batteryPlans, zerohero: 2, 'flow-4free': 1, 'happy-hour': 1 },
      ['dodo', 'flow-4free', 'happy-hour'],
    ],
    ['battery only', false, true, batteryPlans, ['agl-rewards', 'origin']],
    ['solar only', true, false, { ...common, origin: 3 }, ['dodo']],
    ['neither system', false, false, common, []],
  ] as const) {
    it(name + ' · Unsure leads with general supply and keeps every matching circuit', () => {
      const result = compareHome(mixedCatalogue(), createRequest({ home: { solar, battery } }))
      const { usage, circuit, byKey, alternativeKeys, groups } = result.filters
      assert.equal(usage, 'time-of-use')
      assert.equal(circuit, 'unsure')
      assert.equal(result.filters.freeHoursOnly, false)
      assert.equal(result.filters.eveningBoostOnly, false)
      assert.equal(result.filters.noVppOnly, false)
      const rows = new Map(
        [...Object.values(result.versions), result.quote!].map((row) => [row.facts.key, row]),
      )
      assert.deepEqual(groups.flatMap((g) => g.matchingKeys).sort(), [...alternativeKeys].sort())
      assert.deepEqual(
        Object.fromEntries(groups.map((g) => [g.plan, g.matchingKeys.length])),
        expected,
      )
      const unpriced = []
      for (const { plan, matchingKeys, inspectKey } of groups) {
        assert.ok(matchingKeys.includes(inspectKey))
        assert.ok(matchingKeys.every((key) => rows.get(key)?.facts.family === plan))
        assert.equal(byKey[inspectKey]?.controlledLoad, plan === 'agl-rewards' ? null : false)
        if (plan === 'free4') assert.deepEqual([inspectKey], result.free4.keys)
        if (rows.get(inspectKey)!.annualAUD.status === 'held') unpriced.push(plan)
      }
      assert.deepEqual(unpriced.sort(), held)
      assert.equal(Object.keys(byKey).length, 20)
      assert.deepEqual(result.explanations.tracks, solar ? ['buy', 'sell'] : ['buy'])
      assert.deepEqual(Object.keys(result.explanations.byKey), Object.keys(byKey))
      assert.equal(result.recommendations.suggestedKeys.length, Object.keys(expected).length)
      assert.equal(
        result.comparison.comparableKeys.length,
        Object.keys(expected).length - held.length,
      )
      if (!solar || !battery) {
        assert.deepEqual(result.crossovers.summer, {
          status: 'held',
          reason: 'requires-solar-and-battery',
        })
        assert.deepEqual(result.crossovers.winter, result.crossovers.summer)
      }
      for (const [key, row] of rows)
        assert.equal(key in byKey, !('datedExamples' in row || 'status' in row))
      const origin = versionFor(result, 'ORI1214874MRE1@EME')
      assert.deepEqual(origin.exclusions, [])
      assert.deepEqual(
        byKey[origin.facts.key]?.reasons,
        solar || battery ? [] : ['no-solar-or-battery-action'],
      )
      const zero = versionFor(result, 'GLO1127666MRE2@EME')
      assert.deepEqual(
        byKey[zero.facts.key]?.reasons,
        solar && battery ? [] : ['equipment-excluded'],
      )
    })

    it(name + ' · No VPP keeps unconfirmed plans visible and leaves control undecided', () => {
      const result = compareHome(
        mixedCatalogue(),
        createRequest({ home: { solar, battery }, noVppOnly: true }),
      )
      const { noVppOnly, groups, byKey } = result.filters
      assert.equal(noVppOnly, solar && battery)
      assert.deepEqual(
        Object.fromEntries(groups.map((g) => [g.plan, g.matchingKeys.length])),
        expected,
      )
      assert.equal(result.assumptions.vpp, 'ask')
      assert.equal(result.assumptions.retailerControl, 'ask')
      for (const id of ['GLO1127666MRE2@EME', 'GLO1127667MRE2@EME']) {
        const row = versionFor(result, id)
        assert.equal(byKey[row.facts.key]?.vppParticipation, 'optional')
        assert.equal(row.retailerControlPermission, 'unknown')
      }
      assert.equal(byKey[result.quote!.facts.key]?.vppParticipation, 'separate')
      assert.equal(byKey[versionFor(result, one).facts.key]?.vppParticipation, 'not-indicated')
      for (const row of Object.values(result.versions)) {
        if (!('status' in row)) continue
        assert.equal(row.facts.vpp.participation, 'required')
        assert.equal(byKey[row.facts.key], undefined)
        assert.ok(row.ownerQuestions.includes('vpp'))
      }
    })

    it(name + ' · listed hours remain searchable with grid charging declined', () => {
      const result = compareHome(
        mixedCatalogue(),
        createRequest({ home: { solar, battery }, freeHoursOnly: true, gridCharging: 'decline' }),
      )
      const { freeHoursOnly, groups } = result.filters
      assert.equal(freeHoursOnly, true)
      assert.deepEqual(
        Object.fromEntries(groups.map((g) => [g.plan, g.matchingKeys.length])),
        solar && battery ? { ...common, zerohero: 2, 'flow-4free': 1 } : common,
      )
      const ovo = versionFor(result, 'OVO704473MRE26@EME')
      assert.equal(ovo.gridPermission, 'unknown')
      assert.equal(ovo.winter.freeChargeKWh, '0')
      assert.equal(result.assumptions.conditionalGridCharging, false)
    })

    it(
      name + ' · evening boost is active only with both systems, even when sales are declined',
      () => {
        const result = compareHome(
          mixedCatalogue(),
          createRequest({
            home: { solar, battery },
            eveningBoostOnly: true,
            storedSales: 'decline',
          }),
        )
        const { eveningBoostOnly, groups } = result.filters
        assert.equal(eveningBoostOnly, solar && battery)
        const boosted = {
          four4free: 2,
          solarmax: 1,
          origin: 3,
          'agl-rewards': 1,
          zerohero: 2,
          'flow-4free': 1,
          'happy-hour': 1,
        }
        assert.deepEqual(
          Object.fromEntries(groups.map((g) => [g.plan, g.matchingKeys.length])),
          solar && battery ? boosted : expected,
        )
        assert.equal(result.assumptions.conditionalStoredSales, false)
        const covau = versionFor(result, 'COV1117616MRE3@EME')
        assert.equal(result.filters.byKey[covau.facts.key]?.eveningBoost, 'higher')
        assert.equal(covau.storedExportPermission, 'unknown')
        assert.equal(covau.summer.storedSolarKWh, '0')
      },
    )
  }
})

const hero = 'GLO1127666MRE2@EME'
const solarMax = 'COV1117616MRE3@EME'
const one = 'OVO704473MRE26@EME'
const timed = 'OVO704475MRE26@EME'

describe('Annual savings after choosing an exact current plan', () => {
  it('keeps a flat-credit pin and restores a saved sibling after filtering for evening boosts', () => {
    const catalogue = mixedCatalogue()
    const first = compareHome(catalogue, createRequest())
    const current = versionFor(first, one).facts.key
    const kept = versionFor(first, timed).facts.key
    const solar = versionFor(first, solarMax).facts.key
    const saved = createRequest({
      current,
      keptKeys: [kept],
      starredKeys: [kept, solar],
      shortlistOnly: true,
      freeHoursOnly: true,
    })
    const filtered = compareHome(catalogue, { ...saved, eveningBoostOnly: true })
    assert.deepEqual(filtered.filters.groupedAlternativeKeys, [solar])
    assert.deepEqual(filtered.filters.byKey[current]?.reasons, [
      'not-shortlisted',
      'no-evening-boost',
    ])
    assert.deepEqual(filtered.filters.byKey[kept]?.reasons, ['no-evening-boost'])
    assert.deepEqual(filtered.filters.retained, [
      { key: kept, kept: true, starred: true, status: 'outside-filters' },
      { key: solar, kept: false, starred: true, status: 'matching' },
    ])
    assert.deepEqual(filtered.free4.keys, [])
    assert.deepEqual(filtered.comparison.displayKeys, [current, solar, kept])
    assert.deepEqual(filtered.comparison.comparableKeys, [current, solar])
    assert.equal(filtered.reference?.key, current)
    assert.equal(filtered.reference.status, 'indicative')
    assert.ok(kept in filtered.reference.savingsAUD)

    const restored = compareHome(catalogue, saved)
    assert.deepEqual(restored.filters.groupedAlternativeKeys, [kept, solar])
    assert.equal(restored.filters.retained[0]?.status, 'matching')
    assert.deepEqual(restored.reference, filtered.reference)
  })

  it('both systems switch the lead from SolarMax to the separate quote against the same ZEROHERO', () => {
    const catalogue = mixedCatalogue()
    const found = compareHome(
      catalogue,
      createRequest({ lookup: { endpoint: 'globird', planId: hero } }),
    )
    const current = versionFor(found, hero).facts.key
    const solar = versionFor(found, solarMax).facts.key
    const quote = 'agl-battery-rewards-5000'
    assert.deepEqual(found.lookup, [current])
    assert.equal(found.reference, null)

    const comparable = [
      one,
      timed,
      solarMax,
      'GLO1221670MRE1@EME',
      'AGL15385SRE34@EME',
      'ORI1214874MRE1@EME',
    ].map((id) => versionFor(found, id).facts.key)
    for (const [strategy, offered, baseline, agl, covau] of [
      ['balanced', '8.25', '455.88', '33.07', '281.29'],
      ['maximise-earnings', '16.5', '315.65', '296.27', '294.38'],
    ] as const) {
      const result = compareHome(
        catalogue,
        createRequest({
          current,
          strategy,
          lookup: { planId: solarMax },
          starredKeys: [quote, solar],
          shortlistOnly: true,
        }),
      )
      assert.deepEqual(result.lookup, [solar])
      assert.deepEqual(result.comparison.displayKeys, [current, quote, solar])
      assert.deepEqual(result.comparison.comparableKeys, [current, solar, quote])
      const { picks } = result.comparison
      assert.ok(picks)
      assert.deepEqual(picks.annual, [strategy === 'balanced' ? solar : quote])
      if (strategy === 'maximise-earnings') {
        assert.deepEqual(picks.summer, [quote])
        assert.deepEqual(picks.winter, [solar])
        const { byKey } = result.explanations
        assert.equal(byKey[current]?.name, 'ZEROHERO')
        assert.equal(byKey[current]?.summer, 'storedSolarKWh')
        assert.equal(byKey[quote]?.summer, 'storedSolarKWh')
        assert.equal(byKey[solar]?.winter, 'freeChargeKWh')
        assert.equal(decimalNumber(picks.annualGapAUD).toFixed(2), '1.89')
      }
      assert.deepEqual(result.filters.groupedAlternativeKeys, [solar, quote])
      assert.deepEqual(result.filters.byKey[current]?.reasons, ['not-shortlisted'])
      const { reference } = result
      assert.equal(reference?.status, 'indicative')
      assert.equal(reference.key, current)
      assert.equal(decimalNumber(reference.annualAUD).toFixed(2), baseline)
      assert.equal(result.quote?.summer.storedSolarKWh, offered)
      assert.equal(decimalNumber(reference.savingsAUD[quote]).toFixed(2), agl)
      assert.equal(decimalNumber(reference.savingsAUD[solar]).toFixed(2), covau)
      assert.deepEqual(Object.keys(reference.savingsAUD).sort(), [...comparable, quote].sort())
    }

    const reversed = compareHome(
      catalogue,
      createRequest({ current: quote, strategy: 'maximise-earnings' }),
    )
    assert.equal(reversed.reference?.status, 'indicative')
    assert.equal(decimalNumber(reversed.reference.savingsAUD[solar]).toFixed(2), '-1.89')
    assert.ok(!(quote in reversed.reference.savingsAUD))
    assert.ok(!(quote in reversed.versions))
  })

  it('battery only keeps 704473 pinned when Set and forget removes the paid refill', () => {
    const catalogue = mixedCatalogue()
    const home = { solar: false }
    const found = compareHome(catalogue, createRequest({ home }))
    const current = versionFor(found, one).facts.key
    const alternative = versionFor(found, timed).facts.key
    // Summer costs and supply cancel. Winter has 7.307 kWh left after free charging.
    for (const [strategy, pick, winter, paid] of [
      ['balanced', alternative, '3.45', (7.307 / 0.95 ** 2) * 0.1549],
      ['set-and-forget', current, '5.13', 4 * 0.2959 + 3.307 * 0.5111],
    ] as const) {
      const r = compareHome(catalogue, createRequest({ home, current, strategy, circuit: 'no' }))
      assert.deepEqual(r.free4.keys, [pick])
      assert.equal(r.explanations.byKey[pick]?.winter, 'freeChargeKWh')
      const group = r.filters.groups.find((g) => g.plan === 'free4')
      assert.equal(group?.inspectKey, pick)
      assert.deepEqual(group.matchingKeys, [current, alternative])
      assert.ok(!r.filters.alternativeKeys.includes(current))
      const day = r.versions[pick]!.winter.netAUD
      assert.equal(day.status, 'indicative')
      assert.equal(decimalNumber(day.value).toFixed(2), winter)
      assert.equal(r.reference?.status, 'indicative')
      assert.equal(r.reference.key, current)
      assertNear(r.reference.savingsAUD[alternative], 183 * 1.1 * (7.307 * 0.381 - paid))
      assert.ok(!(r.quote!.facts.key in r.reference.savingsAUD))
    }
  })

  for (const solar of [true, false]) {
    it(
      (solar ? 'solar only' : 'neither system') +
        ' favours one paid rate on the same 12 kWh outside free hours',
      () => {
        const catalogue = mixedCatalogue()
        const home = { solar, battery: false }
        const found = compareHome(catalogue, createRequest({ home }))
        const current = versionFor(found, timed).facts.key
        const r = compareHome(
          catalogue,
          createRequest({ home, current, strategy: 'maximise-earnings' }),
        )
        const cheaper = versionFor(r, one)
        assert.equal(r.assumptions.strategy, null)
        assert.equal(r.reference?.status, 'indicative')
        assert.equal(r.reference.savingsAUD[cheaper.facts.key], '281.2106')
        if (solar) {
          const direct = versionFor(r, solarMax)
          assert.equal(decimalNumber(direct.summer.directSolarKWh).toFixed(2), '52.34')
          assert.equal(decimalNumber(direct.winter.directSolarKWh).toFixed(2), '9.70')
          assert.equal(direct.summer.storedSolarKWh, '0')
          assert.equal(r.explanations.byKey[direct.facts.key]?.summer, 'directSolarKWh')
        } else {
          assert.equal(cheaper.summer.freeHouseKWh, '4')
          assert.equal(cheaper.winter.freeHouseKWh, '18.8')
          assert.equal(r.explanations.byKey[cheaper.facts.key]?.winter, 'freeHouseKWh')
          assert.equal(cheaper.winter.directSolarKWh, '0')
        }
      },
    )
  }
})

describe('Pins without a comparable annual cost', () => {
  for (const [planId, reasons] of [
    ['FP11199048MRE2@EME', ['adjusted-imports', 'offer-end']],
    ['OVO704474MRE26@EME', ['controlled-load']],
    ['DOD1110329SRE1@EME', ['retailer-end']],
    ['OVO1110158SRE3@EME', ['dated-window-only']],
    ['ENG1230062MRE1@EME', ['monthly-allowance-and-retailer-control']],
  ] as const) {
    it(planId + ' remains searchable outside suggestions and explains the hold', () => {
      const catalogue = mixedCatalogue()
      const q = createRequest({ strategy: 'maximise-earnings', circuit: 'no', lookup: { planId } })
      const found = compareHome(catalogue, q)
      assert.equal(found.lookup?.length, 1)
      const key = found.lookup[0]!
      assert.equal(found.versions[key]!.facts.planId, planId)
      const r = compareHome(catalogue, { ...q, current: key })
      assert.deepEqual(r.reference, { key, status: 'held', reasons })
      assert.equal(r.comparison.displayKeys[0], key)
      assert.ok(!r.comparison.comparableKeys.includes(key))
      assert.equal(r.quote?.annualAUD.status, 'indicative')
      if (planId === 'FP11199048MRE2@EME')
        assert.equal(versionFor(r, planId).summer.creditAUD, '5.4')
    })
  }

  it('keeps ZEROHERO visible through circuit and equipment conflicts without substituting its sibling', () => {
    const catalogue = mixedCatalogue()
    const current = versionFor(compareHome(catalogue, createRequest()), hero).facts.key
    const circuit = compareHome(catalogue, createRequest({ current, circuit: 'yes' }))
    assert.equal(circuit.free4.period, 'winter')
    assert.deepEqual(circuit.comparison.comparableKeys, [])
    assert.equal(circuit.comparison.picks, null)
    assert.deepEqual(circuit.reference, {
      key: current,
      status: 'held',
      reasons: ['controlled-load'],
    })
    const excluded = compareHome(
      catalogue,
      createRequest({
        current,
        home: { battery: false },
        lookup: { planId: hero },
        keptKeys: [current],
        starredKeys: [current],
        shortlistOnly: true,
      }),
    )
    assert.deepEqual(excluded.lookup, [current])
    assert.deepEqual(excluded.filters.groups, [])
    assert.deepEqual(excluded.filters.byKey[current]?.reasons, ['equipment-excluded'])
    assert.equal(excluded.filters.retained[0]?.status, 'outside-filters')
    assert.deepEqual(excluded.reference, {
      key: current,
      status: 'held',
      reasons: ['requires-battery'],
    })
    assert.equal(excluded.versions[current]!.eligibility, 'excluded')
  })
})
