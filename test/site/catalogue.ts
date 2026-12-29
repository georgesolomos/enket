import { buildRegionalRelease } from '../../src/national/build.ts'
import { dates, network, recurring } from '../fixtures/national.ts'
import { edition } from '../helpers/edition.ts'

// A earns 10¢ then 5¢, B pays 10¢ more supply and earns 20¢ then 10¢.
// Their daily costs tie on the entire second kWh.
export async function tiers() {
  const area = { distributor: 'Local', postcode: '5000' }
  const a = recurring(area, 'Day A')
  const b = recurring(area, 'Day B')
  for (const r of [a, b]) {
    r.purchaseGST = 'included'
    r.directAUDPerKWh = '0'
  }
  a.sale = { from: '18:00', until: '21:00', firstKWh: 2, first: '0.10', tail: '0.05' }
  b.supplyAUD = '1.10'
  b.sale = { ...a.sale, firstKWh: 1, first: '0.20', tail: '0.10' }
  const single = recurring(area, 'Flat')
  single.purchaseGST = 'included'
  single.imports = null
  single.directAUDPerKWh = null
  single.creditDates = 'revision'
  single.schedule = {
    clock: 'LOCAL',
    buy: {
      default: '0.30',
      periods: [{ from: '16:00', until: '20:00', price: '0.40', days: 'daily' }],
    },
    sell: { default: null, periods: [] },
  }
  const files = await buildRegionalRelease({
    ...dates,
    locations: [{ postcode: area.postcode, networks: [area.distributor] }],
    networks: [
      network({
        distributor: area.distributor,
        sites: [
          {
            postcode: area.postcode,
            zone: 'Australia/Adelaide',
            solarYield: Array<number>(12).fill(6),
          },
        ],
        rows: [a, b, single],
        notices: [],
      }),
    ],
  })
  return edition(files)
}

// Isolate the evening premium with one overnight price per offer.
export async function winter() {
  const area = { distributor: 'Local', postcode: '5000' }
  const steady = recurring(area, 'Steady'),
    timed = recurring(area, 'Timed')
  for (const row of [steady, timed]) row.supplyAUD = '1.8823'
  Object.assign(steady.imports!, { night: '0.381', peak: '0.381' })
  Object.assign(timed.imports!, { night: '0.2959', peak: '0.5111' })
  return edition(
    await buildRegionalRelease({
      ...dates,
      locations: [{ postcode: area.postcode, networks: [area.distributor] }],
      networks: [
        network({
          distributor: area.distributor,
          sites: [{ postcode: area.postcode, zone: 'Australia/Adelaide', solarYield: null }],
          rows: [steady, timed],
          notices: [],
        }),
      ],
    }),
  )
}
