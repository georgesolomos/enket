import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { compareHome } from '../../../src/engine.ts'
import { buildCatalogue } from '../../../src/ingest/catalogue.ts'
import { archivedInputs } from '../../fixtures/archived.ts'
import { at, createRequest } from '../../fixtures/home.ts'
import { aglRewards } from '../../fixtures/offers/agl-rewards.ts'
import { flowEV, flowVersions } from '../../fixtures/offers/flow.ts'
import { origin } from '../../fixtures/offers/origin.ts'
import { createCatalogue, input } from '../../fixtures/catalogue.ts'
import { anytime, createCorrection, pilot, versions } from '../../fixtures/pilot.ts'
import { versionFor } from '../../helpers/comparison.ts'

const one = 'OVO704473MRE26@EME'
const topUp = 'OVO704475MRE26@EME'
const single = 'FP11199047MRE2@EME'
const timed = 'FP11199048MRE2@EME'

function alternatives(r: ReturnType<typeof compareHome>) {
  return r.filters.alternativeKeys
    .map((key) => (key === r.quote?.facts.key ? key : r.versions[key]!.facts.planId))
    .sort()
}

describe('No VPP with synthetic listing changes', () => {
  it('keeps an exact pin and restores a saved version when the membership filter clears', () => {
    const [flat, , timedRate] = versions()
    const [, flow] = flowVersions()
    flat.displayName += ' VPP'
    timedRate.displayName += ' VPP'
    flow.electricityContract.variation = 'You must join our virtual power plant.'
    const quote = aglRewards()
    const catalogue = buildCatalogue(
      at,
      [flat, timedRate, flow].map(input),
      [createCorrection([flat, timedRate])],
      quote,
    )
    const first = compareHome(catalogue, createRequest())
    const current = versionFor(first, one).facts.key
    const kept = versionFor(first, topUp).facts.key
    const adjusted = versionFor(first, timed).facts.key
    const saved = createRequest({
      current,
      keptKeys: [kept],
      starredKeys: [kept, adjusted, quote.key],
      shortlistOnly: true,
    })
    const filtered = compareHome(catalogue, { ...saved, noVppOnly: true })
    assert.deepEqual(filtered.filters.groupedAlternativeKeys, [quote.key])
    assert.deepEqual(filtered.filters.byKey[current]?.reasons, [
      'not-shortlisted',
      'vpp-assumed-required',
    ])
    for (const key of [kept, adjusted])
      assert.deepEqual(filtered.filters.byKey[key]?.reasons, ['vpp-assumed-required'])
    assert.deepEqual(filtered.filters.retained, [
      { key: kept, kept: true, starred: true, status: 'outside-filters' },
      { key: adjusted, kept: false, starred: true, status: 'outside-filters' },
      { key: quote.key, kept: false, starred: true, status: 'matching' },
    ])
    assert.equal(filtered.reference?.key, current)
    assert.equal(filtered.reference.status, 'indicative')
    assert.ok(kept in filtered.reference.savingsAUD)

    const restored = compareHome(catalogue, saved)
    assert.deepEqual(restored.filters.groupedAlternativeKeys, [kept, adjusted, quote.key])
    assert.equal(restored.filters.groups[0]?.keptKey, kept)
    assert.deepEqual(restored.reference, filtered.reference)
  })
})

describe('General import rates and controlled load', () => {
  it('keeps identically titled Flow EV offers apart from their standard counterparts', () => {
    const catalogue = createCatalogue(
      ...flowVersions(),
      flowEV('single'),
      flowEV('4free'),
      flowEV('tou'),
    )
    const result = compareHome(catalogue, createRequest({ usage: 'any' }))
    const plans = result.filters.groups.map(({ plan, matchingKeys }) => [
      plan,
      matchingKeys.map((key) => result.versions[key]!.facts.planId),
    ])
    assert.deepEqual(plans, [
      ['flow-4free', ['FP11199378MRE1@EME']],
      ['happy-hour', [timed, single]],
      ['happy-hour-ev', ['FP11199061MRE2@EME', 'FP11199062MRE2@EME']],
      ['flow-4free-ev', ['FP11199377MRE1@EME']],
    ])
  })

  it('leads with Origin general supply even when both circuit versions come first', () => {
    const catalogue = createCatalogue(origin('timed'), origin('flat'), origin())
    const first = compareHome(catalogue, createRequest())
    const current = versionFor(first, 'ORI1214874MRE1@EME').facts.key
    assert.equal(first.filters.groups[0]?.inspectKey, current)
    const yes = compareHome(catalogue, createRequest({ current, circuit: 'yes' }))
    const timedCircuit = versionFor(yes, 'ORI1214875MRE1@EME').facts.key
    assert.equal(yes.filters.groups[0]?.inspectKey, timedCircuit)
    assert.deepEqual(yes.reference, { key: current, status: 'held', reasons: ['controlled-load'] })
  })

  it('separates Happy Hour imports despite the same timed export and unpriced purchases', () => {
    const c = buildCatalogue(at, archivedInputs(), [], aglRewards())
    const first = compareHome(c, createRequest())
    const flat = versionFor(first, single)
    const tou = versionFor(first, timed)
    assert.equal(flat.exportOrigin, 'stored-solar-and-direct')
    assert.equal(flat.summer.purchasesAUD, null)
    assert.deepEqual(first.filters.byKey[flat.facts.key], {
      usage: 'single-rate',
      controlledLoad: false,
      vppParticipation: 'not-indicated',
      freeHours: 'absent',
      eveningBoost: 'higher',
      reasons: ['usage'],
    })
    assert.ok(first.filters.alternativeKeys.includes(tou.facts.key))

    const changed = compareHome(c, createRequest({ usage: 'single-rate' }))
    assert.deepEqual(alternatives(changed), ['AGL15385SRE34@EME', single, 'FXP1125552SRE1@EME'])
    assert.deepEqual(changed.filters.byKey[tou.facts.key]?.reasons, ['usage'])
    assert.deepEqual(changed.free4, { period: 'review', keys: [] })
    assert.deepEqual(changed.versions, first.versions)
    assert.deepEqual(changed.quote, first.quote)

    const boosted = compareHome(c, createRequest({ usage: 'single-rate', eveningBoostOnly: true }))
    assert.deepEqual(alternatives(boosted), [single])

    const any = compareHome(c, createRequest({ usage: 'any' }))
    assert.equal(any.filters.alternativeKeys.length, 20)
    assert.ok(any.filters.alternativeKeys.includes(flat.facts.key))
    assert.ok(any.filters.alternativeKeys.includes(tou.facts.key))
  })

  it('keeps both Origin circuits under timed imports and only compares winter general use on Free 4', () => {
    const c = buildCatalogue(at, archivedInputs(), [], aglRewards())
    const r = compareHome(c, createRequest({ circuit: 'yes' }))
    assert.deepEqual(alternatives(r), [
      'DOD1212809SRE1@EME',
      'GLO1127667MRE2@EME',
      'GLO1221671MRE1@EME',
      'ORI1206310MRE1@EME',
      'ORI1214875MRE1@EME',
      'OVO704474MRE26@EME',
      'OVO704476MRE26@EME',
    ])
    for (const key of r.filters.alternativeKeys) {
      const match = r.filters.byKey[key]
      assert.equal(match?.usage, 'time-of-use')
      assert.equal(match.controlledLoad, true)
      assert.deepEqual(match.reasons, [])
      assert.equal(r.versions[key]!.annualAUD.status, 'held')
    }
    const dodo = versionFor(r, 'DOD1212809SRE1@EME').facts.key
    assert.equal(r.filters.byKey[dodo]?.freeHours, 'listed')
    assert.equal(r.filters.byKey[dodo]?.eveningBoost, 'not-higher')
    const ovo = versionFor(r, 'OVO704474MRE26@EME').facts.key
    assert.equal(r.filters.byKey[ovo]?.eveningBoost, 'uncertain')
    // The uncorrected exports also hold the winter day at 10 kW.
    assert.deepEqual(r.free4, { period: 'review', keys: [] })
    const battery = compareHome(c, createRequest({ home: { solar: false }, circuit: 'yes' }))
    assert.deepEqual(battery.free4, {
      period: 'winter',
      keys: [versionFor(battery, 'OVO704476MRE26@EME').facts.key],
    })
    assert.deepEqual(r.filters.byKey[r.quote!.facts.key], {
      usage: 'time-of-use',
      controlledLoad: null,
      vppParticipation: 'separate',
      freeHours: 'absent',
      eveningBoost: 'higher',
      reasons: ['circuit'],
    })
    const no = compareHome(c, createRequest({ circuit: 'no' }))
    assert.ok(no.filters.alternativeKeys.includes(no.quote!.facts.key))
    assert.deepEqual(no.filters.byKey[versionFor(r, 'ORI1206310MRE1@EME').facts.key]?.reasons, [
      'circuit',
    ])
  })

  it('explains an empty intersection while keeping lookup and a held current quote', () => {
    const quote = aglRewards()
    const c = buildCatalogue(at, archivedInputs(), [], quote)
    const r = compareHome(
      c,
      createRequest({
        usage: 'single-rate',
        circuit: 'yes',
        current: quote.key,
        lookup: { planId: one },
      }),
    )
    const key = versionFor(r, one).facts.key
    assert.equal(r.coverage, 'pilot')
    assert.deepEqual(r.filters.alternativeKeys, [])
    assert.deepEqual(r.lookup, [key])
    assert.deepEqual(r.filters.byKey[key]?.reasons, ['usage', 'circuit'])
    assert.deepEqual(r.reference, { key: quote.key, status: 'held', reasons: ['controlled-load'] })
    assert.equal(r.quote?.annualAUD.status, 'indicative')
  })

  it('retains the exact Free 4 reference and savings through an import mismatch and a strategy reversal', () => {
    const c = pilot()
    const home = { solar: false }
    const original = compareHome(c, createRequest({ home }))
    const current = versionFor(original, one).facts.key
    const other = versionFor(original, topUp).facts.key
    const q = createRequest({ home, current, circuit: 'no', strategy: 'balanced' })
    const general = compareHome(c, q)
    assert.deepEqual(alternatives(general), [topUp])
    assert.deepEqual(general.free4.keys, [other])
    assert.equal(general.reference?.status, 'indicative')

    const flat = compareHome(c, { ...q, usage: 'single-rate' })
    assert.deepEqual(alternatives(flat), ['FXP1125552SRE1@EME'])
    assert.deepEqual(flat.filters.byKey[current]?.reasons, ['usage'])
    assert.deepEqual(flat.reference, general.reference)
    assert.deepEqual(flat.free4.keys, [])

    const restored = compareHome(c, { ...q, usage: 'any', strategy: 'set-and-forget' })
    assert.deepEqual(restored.filters.byKey[current]?.reasons, [])
    assert.deepEqual(restored.free4.keys, [current])
    assert.deepEqual(alternatives(restored), ['FXP1125552SRE1@EME', topUp])
    assert.equal(restored.reference?.key, current)
  })

  it('holds a starred top-up version through the reversal and releases only the choice', () => {
    const catalogue = pilot()
    const home = { solar: false }
    const first = compareHome(catalogue, createRequest({ home }))
    const current = versionFor(first, one).facts.key
    const chosen = versionFor(first, topUp).facts.key
    const saved = createRequest({ home, current, keptKeys: [chosen], starredKeys: [chosen] })
    const balanced = compareHome(catalogue, saved)
    assert.deepEqual(balanced.free4.keys, [chosen])

    const simple = { ...saved, strategy: 'set-and-forget' as const }
    const kept = compareHome(catalogue, simple)
    assert.deepEqual(kept.free4.keys, [current])
    assert.deepEqual(kept.filters.groupedAlternativeKeys, [chosen])
    assert.equal(kept.reference?.key, current)

    const automatic = compareHome(catalogue, { ...simple, keptKeys: [] })
    assert.deepEqual(automatic.filters.groupedAlternativeKeys, [])
    assert.deepEqual(automatic.filters.retained, [
      { key: chosen, kept: false, starred: true, status: 'matching' },
    ])
    const shortlist = compareHome(catalogue, { ...simple, keptKeys: [], shortlistOnly: true })
    assert.deepEqual(shortlist.filters.groupedAlternativeKeys, [chosen])
    assert.deepEqual(shortlist.reference, kept.reference)
  })

  it('keeps verified import types when both purchase schedules are missing', () => {
    const ovo = versions()[0]
    const future = anytime()
    ovo.electricityContract.tariffPeriod[0]!.timeOfUseRates.pop()
    future.electricityContract.tariffPeriod[0]!.singleRate.rates.pop()
    const c = createCatalogue(ovo, future)
    const r = compareHome(c, createRequest())
    for (const row of Object.values(r.versions)) assert.equal(row.facts.purchases, null)
    assert.deepEqual(alternatives(r), [one])
    const filtered = compareHome(c, createRequest({ freeHoursOnly: true }))
    assert.deepEqual(filtered.filters.groups, [])
    assert.deepEqual(filtered.filters.byKey[versionFor(r, one).facts.key]?.reasons, [
      'uncertain-free-hours',
    ])
    assert.deepEqual(
      filtered.filters.byKey[versionFor(r, 'FXP1125552SRE1@EME').facts.key]?.reasons,
      ['usage', 'uncertain-free-hours'],
    )
    assert.deepEqual(alternatives(compareHome(c, createRequest({ usage: 'single-rate' }))), [
      'FXP1125552SRE1@EME',
    ])
    assert.deepEqual(r.free4, { period: 'review', keys: [] })
  })
})

describe('Free hours on a shortlist', () => {
  it('keeps a paid current plan and restores a saved paid refill without changing savings', () => {
    const quote = aglRewards()
    const catalogue = buildCatalogue(at, archivedInputs(), [], quote)
    const first = compareHome(catalogue, createRequest())
    const current = versionFor(first, 'ORI1214874MRE1@EME').facts.key
    const solar = versionFor(first, 'COV1117616MRE3@EME').facts.key
    const saved = createRequest({
      current,
      keptKeys: [quote.key],
      starredKeys: [solar, quote.key],
      shortlistOnly: true,
    })

    const filtered = compareHome(catalogue, { ...saved, freeHoursOnly: true })
    assert.deepEqual(filtered.filters.groupedAlternativeKeys, [solar])
    assert.deepEqual(filtered.filters.byKey[current]?.reasons, ['not-shortlisted', 'no-free-hours'])
    assert.deepEqual(filtered.filters.byKey[quote.key]?.reasons, ['no-free-hours'])
    assert.deepEqual(filtered.filters.retained, [
      { key: quote.key, kept: true, starred: true, status: 'outside-filters' },
      { key: solar, kept: false, starred: true, status: 'matching' },
    ])
    assert.equal(filtered.reference?.key, current)
    assert.equal(filtered.reference.status, 'indicative')
    assert.ok(quote.key in filtered.reference.savingsAUD)

    const restored = compareHome(catalogue, saved)
    assert.deepEqual(restored.filters.groupedAlternativeKeys, [solar, quote.key])
    assert.equal(restored.filters.retained[0]?.status, 'matching')
    assert.deepEqual(restored.reference, filtered.reference)
    assert.deepEqual(restored.quote, filtered.quote)
  })
})
