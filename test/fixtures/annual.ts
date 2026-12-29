import { buildRegionalRelease } from '../../src/national/build.ts'
import { dates, network, recurring } from './national.ts'
import { edition } from '../helpers/edition.ts'

// Invented full-year prices. One fixed 6 kWh/kW/day solar scenario.
// Local midnight at the start of 2027, regional timed supply in cents.
export const sites = [
  ['2601', 'Evoenergy', 'Australia/Sydney', '+11:00', 100],
  ['2113', 'Ausgrid', 'Australia/Sydney', '+11:00', 110],
  ['4005', 'Energex', 'Australia/Brisbane', '+10:00', 90],
  ['5000', 'SA Power Networks', 'Australia/Adelaide', '+10:30', 105],
  ['7004', 'TasNetworks', 'Australia/Hobart', '+11:00', 95],
  ['3002', 'Citipower', 'Australia/Melbourne', '+11:00', 120],
  ['6000', 'Western Power', 'Australia/Perth', '+08:00', 80],
  ['0800', 'Power and Water', 'Australia/Darwin', '+09:30', 100],
] as const

export async function annualEdition() {
  const locations = sites.map(([postcode, name]) => ({ postcode, networks: [name] }))
  const networks = sites.map(([postcode, distributor, zone, , cents]) => {
    const area = { postcode, distributor }
    const flat = recurring(area, 'Flat'),
      timed = recurring(area, 'Timed')
    flat.purchaseGST = timed.purchaseGST = 'included'
    flat.imports = {
      unit: 'KWH',
      midday: '0.30',
      peak: '0.30',
      night: '0.30',
      shoulder: '0.30',
      window: null,
    }
    timed.imports = {
      unit: 'KWH',
      midday: '0.10',
      peak: '0.45',
      night: '0.20',
      shoulder: '0.30',
      window: null,
    }
    timed.supplyAUD = (cents / 100).toFixed(2)
    return network({
      distributor,
      sites: [{ postcode, zone, solarYield: Array<number>(12).fill(6) }],
      rows: [flat, timed],
      notices: [],
    })
  })
  return edition(await buildRegionalRelease({ ...dates, locations, networks }))
}
