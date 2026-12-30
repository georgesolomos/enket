import { sunlight } from '../../src/national/sunlight.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import type { Projection, Site } from '../../src/national/regions.ts'
import type { Revision, Recurring, Strategy, Dated } from '../../src/national/terms.ts'
import { edition } from '../helpers/edition.ts'
import { dates, identity, network, recurring, strategy, timer } from './national.ts'

// Portable examples only. No source captures, pilot selections or authority.
export const town = { distributor: 'Horizon Power', confirmArea: 'Town supply only' }
const split = ['Ausgrid', 'Endeavour']
const essential = 'Essential Energy Far West'
const vic = 'AusNet Services (electricity)'
const sa = 'SA Power Networks'
const west = 'Western Power'
const north = 'Power and Water'

const single = [
  ['2601', 'Evoenergy'],
  ['2113', 'Endeavour'],
  ['2648', essential],
  ['4810', 'Ergon'],
  ['7004', 'TasNetworks'],
  ['3002', 'Citipower'],
  ['3040', 'Jemena'],
  ['3350', 'Powercor'],
  ['3150', 'United Energy'],
] as const
const locations = [
  ...single
    .filter(([code]) => !['2113', '2648'].includes(code))
    .map(([postcode, name]) => ({ postcode, networks: [name] })),
  { postcode: '2113', networks: split },
  { postcode: '2648', networks: [essential, 'Essential Energy Standard', 'Essential Energy'] },
  { postcode: '4005', networks: ['Energex'] },
  { postcode: '3062', networks: [vic, 'Jemena'] },
  { postcode: '5000', networks: [sa] },
  { postcode: '5006', networks: [sa] },
  { postcode: '6000', networks: [west] },
  { postcode: '0800', networks: [north] },
  { postcode: '6725', networks: [town.distributor], confirmArea: town.confirmArea },
]

function flat(postcode: string, distributor: string, revision: number) {
  const id = 'CASE' + postcode + 'SRE' + revision + (postcode.startsWith('3') ? '@VEC' : '@EME')
  return { ...strategy({ postcode, distributor }, id), name: 'Ordinary supply' }
}

function manual(postcode: string, distributor: string, timed: boolean): Strategy {
  const nt = distributor === north
  const scope = identity(
    { postcode, distributor },
    timed ? 'example-timed' : 'example-flat',
    nt ? 'north' : 'west',
    true,
  )
  const ordinary = {
    dailyAUD: '1.20',
    middayAUDPerKWh: '0.27',
    eveningAUDPerKWh: '0.27',
    nightAUDPerKWh: '0.27',
  }
  const cheaper = nt
    ? { dailyAUD: '1', middayAUDPerKWh: '0.16', eveningAUDPerKWh: '0.32', nightAUDPerKWh: '0.32' }
    : {
        dailyAUD: '1.10',
        middayAUDPerKWh: '0.08',
        eveningAUDPerKWh: '0.48',
        nightAUDPerKWh: '0.20',
      }

  return {
    ...scope,
    kind: 'strategy',
    clock: 'LOCAL',
    name: timed ? 'Day saver' : 'One price',
    effectiveTo: nt ? '2027-06-30T14:30:00Z' : null,
    expiresAt: '2027-02-01T00:00:00Z',
    timing: timed ? 'time-of-use' : 'no-time-discount',
    rates: timed ? cheaper : ordinary,
    checks: [...scope.checks, ...(timed ? [nt ? 'class-3a' : 'ami-available-and-installed'] : [])],
  }
}

function dated(postcode: string, distributor: string): Dated {
  const base = timer({ postcode, distributor })
  if (distributor === vic)
    return {
      ...base,
      basis: 'disputed',
      retailerDailyKWh: null,
      unit: 'missing',
      listedPrice: '0.12',
      checks: [...base.checks, 'conflicting-free-claim', 'confirm-eligibility'],
    }
  return {
    ...base,
    basis: 'solar-sharer',
    offerType: 'STANDING',
    clock: distributor === 'Ausgrid' ? 'AEST' : 'LOCAL',
    checks: [...base.checks, 'solar-sharer-opt-in'],
  }
}

function offers(): Recurring[] {
  const row = (id: string) => recurring({ postcode: '5000', distributor: sa }, id + '1@EME')
  const circuit = row('CIRCUIT')
  circuit.imports!.window!.dailyKWh = null
  const discount = row('DISCOUNT')
  discount.imports!.window!.dailyKWh = 16
  discount.imports!.window!.excessAUDPerKWh = '0.20'
  const reward = row('REWARD')
  reward.imports!.window!.from = '12:00'
  reward.imports!.window!.excessAUDPerKWh = '0.20'
  const sale = { from: '18:00', until: '21:00', firstKWh: 2, first: '0.30', tail: '0.10' } as const
  return [
    row('BASE'),
    { ...row('EXPORT'), supplyAUD: '1.10', directAUDPerKWh: '0.10' },
    { ...row('FREE'), vpp: 'assumed-required' },
    { ...circuit, controlledLoad: true },
    { ...discount, directAUDPerKWh: '0', sale, payment: { onTime: 5, debit: 5 } },
    {
      ...reward,
      directAUDPerKWh: '0',
      sale: { ...sale, first: '0.15', tail: '0.05' },
      requires: ['battery', 'solar'],
      vpp: 'optional',
      reward: { noEveningImportsAUD: '0.80', examplePercent: 85 },
    },
    ...(['disputed', 'closed'] as const).map(
      (enrolment): Recurring => ({
        ...row(enrolment.toUpperCase()),
        enrolment,
        requires: ['battery', 'solar'],
        imports: null,
        importHold: 'adjusted-imports',
        directAUDPerKWh: '0',
        sale,
      }),
    ),
    {
      ...row('MANAGED'),
      requires: ['battery', 'solar'],
      vpp: 'required',
      retailerControl: 'required',
      imports: null,
      importHold: 'subscription',
    },
  ]
}
const zones: Record<string, Site['zone']> = {
  '2601': 'Australia/Sydney',
  '2113': 'Australia/Sydney',
  '2648': 'Australia/Broken_Hill',
  '4810': 'Australia/Brisbane',
  '7004': 'Australia/Hobart',
  '3002': 'Australia/Melbourne',
  '3040': 'Australia/Melbourne',
  '3350': 'Australia/Melbourne',
  '3150': 'Australia/Melbourne',
  '4005': 'Australia/Brisbane',
  '3062': 'Australia/Melbourne',
  '5000': 'Australia/Adelaide',
  '6000': 'Australia/Perth',
  '0800': 'Australia/Darwin',
  '6725': 'Australia/Perth',
}
// Select a representative city explicitly. A shared clock or network
// does not establish that a regional postcode has the capital's sunlight.
const cities: Record<string, keyof typeof sunlight> = {
  '2601': 'Canberra',
  '2113': 'Sydney',
  '4005': 'Brisbane',
  '7004': 'Hobart',
  '3002': 'Melbourne',
  '3040': 'Melbourne',
  '3150': 'Melbourne',
  '3062': 'Melbourne',
  '5000': 'Adelaide',
  '6000': 'Perth',
  '0800': 'Darwin',
}
export async function australianEdition(previous?: string) {
  return nationalEdition(offers(), previous)
}

async function nationalEdition(adelaide: Recurring[], previous?: string) {
  const entries: Revision[] = [
    ...adelaide.map((row) => ({ ...row, directAllDay: true as const })),
    dated('2113', 'Ausgrid'),
    dated('4005', 'Energex'),
    dated('3062', vic),
    ...single.map(([code, network]) => flat(code, network, previous && code === '2601' ? 2 : 1)),
    manual('6000', west, false),
    ...(previous ? [] : [manual('6000', west, true)]),
    manual('0800', north, false),
    manual('0800', north, true),
    manual('6725', town.distributor, false),
  ]

  const networks = [...Map.groupBy(entries, (r) => r.distributor)].map(([distributor, rows]) => {
    const sites = [...new Set(rows.map((r) => r.postcode))].map((postcode) => ({
      postcode,
      zone: zones[postcode]!,
      ...(postcode === '6725' && { confirmArea: town.confirmArea }),
      ...(cities[postcode]
        ? { solarCity: cities[postcode], solarYield: sunlight[cities[postcode]].daily }
        : { solarYield: null }),
    }))
    const notices: Projection['notices'] = []
    if (previous && distributor === west)
      notices.push({ postcode: '6000', key: manual('6000', west, true).key, reason: 'withdrawn' })
    if (previous && distributor === 'Evoenergy')
      notices.push({ postcode: '2601', key: flat('2601', distributor, 1).key, reason: 'replaced' })
    return network({ distributor, sites, rows, notices })
  })
  const { files, manifest } = await buildRegionalRelease({ ...dates, locations, networks })
  return edition({ files, manifest }, previous)
}

// Use either the pair for payment edits or all nine Adelaide offers to exercise filters.
// Use short display names while keeping the exact plan IDs and price terms.
export async function showcaseEdition(scope: 'payment' | 'filters') {
  const postcode = '5000'
  const rows = offers()
    .filter((r) => scope === 'filters' || r.planId === 'BASE1@EME' || r.planId === 'DISCOUNT1@EME')
    .map((r) => ({
      ...r,
      name: r.planId.charAt(0) + r.planId.slice(1).replace('1@EME', '').toLowerCase(),
      directAllDay: true as const,
    }))
  // A move away from Adelaide must still resolve against all fictional supplies.
  if (scope === 'filters') return nationalEdition(rows)
  return edition(
    await buildRegionalRelease({
      ...dates,
      locations: [{ postcode, networks: [sa] }],
      networks: [
        network({
          distributor: sa,
          sites: [
            {
              postcode,
              zone: 'Australia/Adelaide',
              solarCity: 'Adelaide',
              solarYield: sunlight.Adelaide.daily,
            },
          ],
          rows,
          notices: [],
        }),
      ],
    }),
  )
}
