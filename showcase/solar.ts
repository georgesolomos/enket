import { buildRegionalRelease } from '../src/national/build.ts'
import { dates, network, recurring } from '../test/fixtures/national.ts'
import { edition } from '../test/helpers/edition.ts'

// Two invented schedules for a house with both panels and storage.
// The full price clock for these examples is defined in rates.ts.
export async function solarEdition() {
  const area = { postcode: '5000', distributor: 'Example network' }
  const daytime = recurring(area, 'Sun Saver')
  const evening = recurring(area, 'Evening Boost')
  for (const plan of [daytime, evening]) plan.purchaseGST = 'included'
  daytime.supplyAUD = '1.10'
  daytime.directAUDPerKWh = '0.07'
  Object.assign(daytime.imports!, { night: '0.18', peak: '0.36', shoulder: '0.31' })
  evening.supplyAUD = '1.50'
  Object.assign(evening.imports!, { night: '0.22', peak: '0.54', shoulder: '0.34' })
  evening.sale = { from: '18:00', until: '21:00', firstKWh: 15, first: '0.26', tail: '0.04' }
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
