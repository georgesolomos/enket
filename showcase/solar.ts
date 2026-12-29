import { buildRegionalRelease } from '../src/national/build.ts'
import { dates, network, recurring } from '../test/fixtures/national.ts'
import { edition } from '../test/helpers/edition.ts'

// Two invented schedules for a house with both panels and storage.
// The same explicit schedules feed the worker and the price clock.
export async function solarEdition() {
  const area = { postcode: '5000', distributor: 'Example network' }
  const daytime = recurring(area, 'Sun Saver')
  const evening = recurring(area, 'Evening Boost')
  for (const plan of [daytime, evening]) {
    const boost = plan === evening
    plan.purchaseGST = 'included'
    plan.supplyAUD = boost ? '1.50' : '1.10'
    plan.imports = null
    plan.directAUDPerKWh = null
    plan.creditDates = 'revision'
    plan.schedule = {
      clock: 'LOCAL',
      buy: {
        default: boost ? '0.34' : '0.31',
        periods: [
          { days: 'daily', from: '00:00', until: '06:00', price: boost ? '0.22' : '0.18' },
          {
            days: 'daily',
            from: '11:00',
            until: '15:00',
            price: '0',
            allowance: { firstKWh: 24, excess: null },
          },
          { days: 'daily', from: '16:00', until: '20:00', price: boost ? '0.54' : '0.36' },
        ],
      },
      sell: { default: boost ? '0.04' : '0.07', periods: [] },
    }
    if (boost)
      plan.schedule.stored = {
        default: null,
        periods: [
          {
            days: 'daily',
            from: '18:00',
            until: '21:00',
            price: '0.26',
            allowance: { firstKWh: 15, excess: '0.04' },
          },
        ],
      }
  }
  const solarYield = [6, 6, 6, 1.7, 1.7, 1.7, 1.7, 1.7, 1.7, 6, 6, 6]
  return edition(
    await buildRegionalRelease({
      ...dates,
      locations: [{ postcode: area.postcode, networks: [area.distributor] }],
      networks: [
        network({
          distributor: area.distributor,
          sites: [{ postcode: area.postcode, zone: 'Australia/Adelaide', solarYield }],
          rows: [daytime, evening],
          notices: [],
        }),
      ],
    }),
  )
}
