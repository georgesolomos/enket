import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createRequest } from '../../test/fixtures/home.ts'
import { aglRewards } from '../../test/fixtures/offers/agl-rewards.ts'
import { freeWindow } from '../../test/fixtures/recurring.ts'
import type { AdjustedVersion, OriginVersion, ZeroheroVersion } from './catalogue.ts'
import { request } from './day.ts'
import { filterOffers } from './filters.ts'

const current = 'a'.repeat(64)
const other = 'b'.repeat(64)
const circuit = 'c'.repeat(64)

function row(key: string, annual: bigint | null, winter: bigint | null, controlledLoad = false) {
  const facts = freeWindow({ key, controlledLoad })
  return { annual, winter, result: { facts, exclusions: [], directSolarRate: { price: null } } }
}

function happyHour(key: string, usage: AdjustedVersion['usage'], options: { ev?: boolean } = {}) {
  const facts: AdjustedVersion = {
    ...freeWindow({ key }),
    family: 'happy-hour',
    endpoint: 'flow-power',
    controlledLoad: false,
    usage,
    requires: ['solar', 'battery', 'smart-meter'],
    importBasis: 'adjusted',
    purchases: null,
    fairUseExampleKWh: null,
    freeWindow: 'none',
    government: [],
    retailer: { basis: 'timed', outsideAUDPerKWh: '0', evening: null },
  }
  if (options.ev) facts.requires.push('ev', 'existing-customer')
  const directSolarRate = { price: facts.retailer.outsideAUDPerKWh }
  return { annual: null, winter: null, result: { facts, exclusions: [], directSolarRate } }
}

describe('No VPP', () => {
  it('keeps optional membership despite a required checkbox and distinguishes separate enrolment', () => {
    const hero: ZeroheroVersion = {
      ...freeWindow({ key: other }),
      family: 'zerohero',
      endpoint: 'globird',
      requires: ['solar', 'battery', 'smart-meter'],
      vpp: {
        participation: 'optional',
        signUpCheckbox: 'required',
        connection: 'separate-inverter-details',
        selfScheduling: true,
        eventCredit: 'excluded',
      },
      government: [],
      fairUseExampleKWh: null,
      purchases: null,
      noonWindow: null,
      lowImport: null,
      retailer: {
        basis: 'timed',
        outsideAUDPerKWh: '0',
        base: { from: '16:00', until: '23:00', audPerKWh: '0.02' },
        inclusive: null,
      },
    }
    const quote = aglRewards()
    const rows = [hero, quote].map((facts) => ({
      annual: null,
      winter: null,
      result: { facts, exclusions: [], directSolarRate: { price: null } },
    }))
    const query = request.parse(createRequest({ vpp: 'decline', retailerControl: 'decline' }))
    assert.equal(filterOffers(query, rows).filters.noVppOnly, false)
    const { filters } = filterOffers({ ...query, noVppOnly: true }, rows)
    assert.equal(filters.noVppOnly, true)
    assert.equal(filters.byKey[other]?.vppParticipation, 'optional')
    assert.equal(filters.byKey[quote.key]?.vppParticipation, 'separate')
    assert.deepEqual(filters.groupedAlternativeKeys, [other, quote.key])
  })

  it('screens an unexplained VPP label before selection and leaves silent terms unresolved', () => {
    const labelled = row(other, 1n, 1n)
    labelled.result.facts.vpp = { participation: 'assumed-required' }
    const rows = [labelled, row(current, 2n, 2n)]
    const query = request.parse(createRequest({ vpp: 'allow', keptKeys: [other] }))
    assert.deepEqual(filterOffers(query, rows).free4.keys, [other])
    const { filters, free4 } = filterOffers({ ...query, noVppOnly: true }, rows)
    assert.equal(filters.byKey[other]?.vppParticipation, 'assumed-required')
    assert.deepEqual(filters.byKey[other]?.reasons, ['vpp-assumed-required'])
    assert.equal(filters.byKey[current]?.vppParticipation, 'not-indicated')
    assert.deepEqual(filters.alternativeKeys, [current])
    assert.deepEqual(free4.keys, [current])
    assert.equal(filters.retained[0]?.status, 'outside-filters')
    for (const home of [{ solar: false }, { battery: false }]) {
      const changed = filterOffers(
        { ...query, home: { ...query.home, ...home }, noVppOnly: true },
        rows,
      )
      assert.equal(changed.filters.noVppOnly, false)
      assert.equal(changed.filters.groups[0]?.inspectKey, other)
    }
  })
})

describe('Evening export boost', () => {
  for (const [label, daytime, evening, status, reasons] of [
    ['higher by one price unit', '0.10', '0.100000000000000001', 'higher', []],
    ['equal at different precisions', '0.10', '0.1', 'not-higher', ['no-evening-boost']],
    ['lower by one price unit', '0.10', '0.099999999999999999', 'not-higher', ['no-evening-boost']],
    ['unknown evening credit', '0.00', null, 'uncertain', ['uncertain-evening-boost']],
    ['unknown daytime credit', null, '0.27', 'uncertain', ['uncertain-evening-boost']],
  ] as const) {
    it(label + ' · compares listed prices before storage losses or rounding', () => {
      const facts: OriginVersion = {
        ...freeWindow({ key: other }),
        family: 'origin',
        endpoint: 'origin',
        circuit: null,
        meterTypes: ['Type 4', 'Type 4a'],
        inverterOrExportLimitKW: 50,
        government: [],
        fairUseExampleKWh: null,
        purchases: null,
        retailer: {
          basis: 'timed',
          pricing: 'single-per-window',
          outsideAUDPerKWh: daytime,
          evening: { from: '17:00', until: '21:00', audPerKWh: evening },
        },
      }
      const result = { facts, exclusions: [], directSolarRate: { price: daytime } }
      const rows = [{ annual: null, winter: null, result }]
      const query = request.parse(createRequest({ storedSales: 'decline' }))
      const all = filterOffers(query, rows).filters
      assert.equal(all.eveningBoostOnly, false)
      assert.equal(all.byKey[other]?.eveningBoost, status)
      assert.deepEqual(all.alternativeKeys, [other])

      const filtered = filterOffers({ ...query, eveningBoostOnly: true }, rows).filters
      assert.deepEqual(filtered.byKey[other]?.reasons, reasons)
      assert.deepEqual(filtered.alternativeKeys, status === 'higher' ? [other] : [])
    })
  }

  it('compares the listed volume tier with zero and never borrows the tail price', () => {
    const flow = happyHour(other, 'TIME_OF_USE')
    const tier = flow.result.facts.retailer
    tier.evening = {
      from: '17:30',
      until: '21:30',
      firstKWh: 15,
      firstAUDPerKWh: '0.35',
      tailAUDPerKWh: null,
      dailyOrder: null,
    }
    const query = request.parse(createRequest({ eveningBoostOnly: true, starredKeys: [other] }))
    assert.deepEqual(filterOffers(query, [flow]).filters.alternativeKeys, [other])

    tier.evening.tailAUDPerKWh = '0.10'
    tier.evening.firstAUDPerKWh = null
    const missing = filterOffers(query, [flow]).filters
    assert.deepEqual(missing.byKey[other]?.reasons, ['uncertain-evening-boost'])
    assert.deepEqual(missing.retained, [
      { key: other, kept: false, starred: true, status: 'outside-filters' },
    ])

    tier.evening.firstAUDPerKWh = '0.00'
    assert.deepEqual(filterOffers(query, [flow]).filters.byKey[other]?.reasons, [
      'no-evening-boost',
    ])
  })

  it('clears a hidden boost filter when either system is removed, retaining the exact choice', () => {
    const query = request.parse(createRequest({ eveningBoostOnly: true, keptKeys: [other] }))
    const rows = [row(other, null, null)]
    assert.deepEqual(filterOffers(query, rows).filters.groups, [])
    for (const home of [{ solar: false }, { battery: false }]) {
      const changed = filterOffers({ ...query, home: { ...query.home, ...home } }, rows).filters
      assert.equal(changed.eveningBoostOnly, false)
      assert.equal(changed.byKey[other]?.eveningBoost, 'uncertain')
      assert.deepEqual(changed.byKey[other]?.reasons, [])
      assert.equal(changed.groups[0]?.keptKey, other)
      assert.equal(changed.retained[0]?.status, 'matching')
    }
  })
})

describe('Listed free hours', () => {
  it('distinguishes a listed window from verified absence and missing evidence before grouping', () => {
    const listed = row(other, null, null)
    listed.result.facts.fairUseExampleKWh = null
    const absent = happyHour(current, 'TIME_OF_USE')
    const uncertain = row(circuit, null, null, true)
    uncertain.result.facts.purchases = null
    const rows = [uncertain, absent, listed]
    const query = request.parse(createRequest({ keptKeys: [circuit], starredKeys: [circuit] }))

    const all = filterOffers(query, rows).filters
    assert.equal(all.freeHoursOnly, false)
    assert.deepEqual(all.alternativeKeys, [circuit, current, other])
    assert.equal(all.groups[0]?.inspectKey, circuit)
    assert.equal(all.byKey[other]?.freeHours, 'listed')
    assert.equal(all.byKey[current]?.freeHours, 'absent')
    assert.equal(all.byKey[circuit]?.freeHours, 'uncertain')

    const filtered = filterOffers({ ...query, freeHoursOnly: true }, rows).filters
    assert.deepEqual(filtered.alternativeKeys, [other])
    assert.deepEqual(filtered.byKey[current]?.reasons, ['no-free-hours'])
    assert.deepEqual(filtered.byKey[circuit]?.reasons, ['uncertain-free-hours'])
    assert.deepEqual(filtered.groups[0]?.matchingKeys, [other])
    assert.equal(filtered.groups[0]?.inspectKey, other)
    assert.equal(filtered.groups[0]?.keptKey, circuit)
    assert.deepEqual(filtered.retained, [
      { key: circuit, kept: true, starred: true, status: 'outside-filters' },
    ])
  })

  it('keeps adjusted hours with missing caps distinct from an unverified schedule', () => {
    const flow = happyHour(other, 'TIME_OF_USE')
    const facts = flow.result.facts
    facts.family = 'flow-4free'
    facts.freeWindow = { from: '11:00', until: '15:00', hourlyKWh: null, totalKWh: null }
    const query = request.parse(createRequest({ freeHoursOnly: true, gridCharging: 'decline' }))
    assert.deepEqual(filterOffers(query, [flow]).filters.alternativeKeys, [other])

    facts.freeWindow = null
    const missing = filterOffers(query, [flow]).filters
    assert.deepEqual(missing.byKey[other]?.reasons, ['uncertain-free-hours'])
    assert.deepEqual(missing.groups, [])
  })
})

describe('Which recurring version to inspect first', () => {
  const query = request.parse(createRequest({ usage: 'any' }))

  const flatKey = '1'.repeat(64)
  const timedKey = '2'.repeat(64)
  const evKey = '3'.repeat(64)

  it('groups import variants in catalogue order but keeps the EV product separate', () => {
    const flat = happyHour(flatKey, 'SINGLE_RATE')
    const ev = happyHour(evKey, 'TIME_OF_USE', { ev: true })
    const timed = happyHour(timedKey, 'TIME_OF_USE')
    const rows = [flat, ev, timed]

    const { groups } = filterOffers(query, rows).filters
    assert.deepEqual(groups, [
      {
        plan: 'happy-hour',
        versionKeys: [flatKey, timedKey],
        matchingKeys: [flatKey, timedKey],
        inspectKey: flatKey,
        keptKey: null,
        automatic: { key: flatKey, basis: 'catalogue' },
      },
      {
        plan: 'happy-hour-ev',
        versionKeys: [evKey],
        matchingKeys: [evKey],
        inspectKey: evKey,
        keptKey: null,
        automatic: { key: evKey, basis: 'catalogue' },
      },
    ])
    const reversed = filterOffers(query, [timed, flat]).filters
    assert.equal(reversed.groups[0]?.inspectKey, timedKey)
  })

  it('keeps nonmatching siblings inspectable but omits plans with no matches', () => {
    const rows = [
      happyHour(flatKey, 'SINGLE_RATE'),
      row(other, 0n, 0n),
      happyHour(timedKey, 'TIME_OF_USE'),
    ]
    const { groups } = filterOffers({ ...query, usage: 'single-rate' }, rows).filters
    assert.deepEqual(groups, [
      {
        plan: 'happy-hour',
        versionKeys: [flatKey, timedKey],
        matchingKeys: [flatKey],
        inspectKey: flatKey,
        keptKey: null,
        automatic: { key: flatKey, basis: 'catalogue' },
      },
    ])
  })
})

describe('Free 4 selection within matching imports and circuits', () => {
  const query = request.parse(createRequest({ current, usage: 'time-of-use', circuit: 'unsure' }))

  it('keeps an exact annual tie including the pin, with only other versions as alternatives', () => {
    const r = filterOffers(query, [
      row(circuit, null, -1n, true),
      row(other, 0n, 1n),
      row(current, 0n, 2n),
    ])

    assert.deepEqual(r.free4, { period: 'annual', keys: [other, current] })
    assert.equal(r.filters.groups[0]?.inspectKey, other)
    assert.equal(r.filters.groups[0]?.automatic.basis, 'annual')
    assert.deepEqual(r.filters.alternativeKeys, [circuit, other])
  })

  it('uses a supported annual amount before a better winter day on a held version', () => {
    const r = filterOffers(query, [row(current, null, -1n), row(other, 1n, 2n)])
    assert.deepEqual(r.free4, { period: 'annual', keys: [other] })
  })

  it('replaces earlier ties with a one-unit saving, even for negative costs', () => {
    const best = 'd'.repeat(64)
    const r = filterOffers(query, [row(current, -2n, 0n), row(other, -2n, 0n), row(best, -3n, 1n)])
    assert.deepEqual(r.free4, { period: 'annual', keys: [best] })
  })

  it('falls back to winter only within the chosen circuit, even when general costs are all held', () => {
    const rows = [row(circuit, null, 0n, true), row(current, null, null)]
    const unsure = filterOffers(query, rows)
    assert.deepEqual(unsure.free4, { period: 'review', keys: [] })
    assert.deepEqual(unsure.filters.groups, [
      {
        plan: 'free4',
        versionKeys: [circuit, current],
        matchingKeys: [circuit, current],
        inspectKey: current,
        keptKey: null,
        automatic: { key: current, basis: 'review' },
      },
    ])
    const controlled = filterOffers({ ...query, circuit: 'yes' }, rows)
    assert.deepEqual(controlled.free4, { period: 'winter', keys: [circuit] })
    assert.equal(controlled.filters.groups[0]?.automatic.basis, 'winter')
    assert.deepEqual(controlled.filters.groups[0]?.matchingKeys, [circuit])
    assert.deepEqual(controlled.filters.byKey[current]?.reasons, ['circuit'])
  })

  it('retains every independent mismatch even without a priced quote', () => {
    const quote = aglRewards()
    const r = filterOffers(
      { ...query, home: { ...query.home, battery: false }, usage: 'single-rate', circuit: 'yes' },
      [
        {
          result: {
            facts: quote,
            exclusions: ['requires-battery'],
            directSolarRate: { price: '0.01' },
          },
          annual: null,
          winter: null,
        },
      ],
    )
    assert.deepEqual(r.filters.byKey[quote.key], {
      usage: 'time-of-use',
      controlledLoad: null,
      vppParticipation: 'separate',
      freeHours: 'absent',
      eveningBoost: 'higher',
      reasons: ['usage', 'circuit', 'equipment-excluded'],
    })
    assert.deepEqual(r.filters.alternativeKeys, [])
    assert.deepEqual(r.filters.groups, [])
  })
})

describe('Exact choices and shortlist', () => {
  const query = request.parse(createRequest({ current }))
  const rows = [row(current, 1n, 1n), row(other, 2n, 2n), row(circuit, null, 0n, true)]

  it('allows a matching circuit choice without changing the general suggestion or pin', () => {
    const result = filterOffers({ ...query, keptKeys: [circuit] }, rows)
    const group = result.filters.groups[0]
    assert.equal(group?.inspectKey, circuit)
    assert.equal(group.keptKey, circuit)
    assert.deepEqual(group.automatic, { key: current, basis: 'annual' })
    assert.deepEqual(result.free4.keys, [current])
    assert.deepEqual(result.filters.groupedAlternativeKeys, [circuit])

    const automatic = filterOffers(query, rows)
    assert.equal(automatic.filters.groups[0]?.inspectKey, current)
    assert.deepEqual(automatic.filters.groupedAlternativeKeys, [])
    assert.deepEqual(automatic.filters.alternativeKeys, [other, circuit])
  })

  it('keeps a conflicting choice visible and restores it only when it matches', () => {
    const kept = { ...query, keptKeys: [other], starredKeys: [other] }
    const yes = filterOffers({ ...kept, circuit: 'yes' }, rows).filters
    assert.equal(yes.groups[0]?.keptKey, other)
    assert.equal(yes.groups[0]?.inspectKey, circuit)
    assert.deepEqual(yes.retained, [
      { key: other, kept: true, starred: true, status: 'outside-filters' },
    ])
    assert.deepEqual(yes.byKey[other]?.reasons, ['circuit'])

    const flat = filterOffers({ ...kept, usage: 'single-rate' }, rows).filters
    assert.deepEqual(flat.groups, [])
    assert.deepEqual(flat.retained, yes.retained)

    const restored = filterOffers({ ...kept, circuit: 'no' }, rows).filters
    assert.equal(restored.groups[0]?.inspectKey, other)
    assert.equal(restored.retained[0]?.status, 'matching')
  })

  it('applies shortlist to exact revisions before choosing among matches', () => {
    const shortlist = { ...query, shortlistOnly: true, keptKeys: [current] }
    const empty = filterOffers(shortlist, rows)
    assert.deepEqual(empty.filters.groups, [])
    assert.deepEqual(empty.free4.keys, [])

    const result = filterOffers({ ...shortlist, starredKeys: [circuit, other] }, rows)
    assert.deepEqual(result.filters.byKey[current]?.reasons, ['not-shortlisted'])
    assert.deepEqual(result.filters.groups[0]?.matchingKeys, [other, circuit])
    assert.deepEqual(result.filters.groupedAlternativeKeys, [other])
    assert.deepEqual(result.free4.keys, [other])
  })

  it('cannot transfer a missing star or choice to its replacement', () => {
    const result = filterOffers(
      { ...query, keptKeys: [other], starredKeys: [other], shortlistOnly: true },
      [row(current, 0n, 0n)],
    )
    assert.deepEqual(result.filters.retained, [
      { key: other, kept: true, starred: true, status: 'unavailable' },
    ])
    assert.deepEqual(result.filters.groups, [])
  })

  it('rejects conflicting choices for one plan even when a filter hides one', () => {
    assert.throws(
      () => filterOffers({ ...query, keptKeys: [other, circuit], circuit: 'no' }, rows),
      /one version per plan/,
    )
  })
})
