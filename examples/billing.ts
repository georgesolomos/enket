// One synthetic Adelaide day. No cached retailer data or household file required.
import { detail } from '../src/ingest/source.ts'
import { normalise } from '../src/offer.ts'
import { compileSchedule, type BillingTerms } from '../src/billing/schedule.ts'
import { bill } from '../src/billing/bill.ts'

export const rate = (unitPrice: string) => ({ unitPrice, measureUnit: 'KWH' })
const revision = { brand: 'example', planId: 'summer', lastUpdated: '2025-11-01T00:00:00Z' }
const period = {
  startDate: '07-01',
  endDate: '06-30',
  dailySupplyCharge: '1.1000',
  dailySupplyChargeType: 'SINGLE',
  rateBlockUType: 'singleRate',
  singleRate: { rates: [rate('0.32123456')] },
}
const feedIn = { tariffUType: 'singleTariff', singleTariff: { rates: [rate('0.0800')] } }

export const source = {
  ...revision,
  customerType: 'RESIDENTIAL',
  fuelType: 'ELECTRICITY',
  displayName: 'Example',
  effectiveFrom: '2025-12-01T00:00:00Z',
  electricityContract: { timeZone: 'LOCAL', tariffPeriod: [period], solarFeedInTariff: [feedIn] },
}
export const day = {
  start: '2026-01-11T13:30:00Z',
  end: '2026-01-12T13:30:00Z',
  timeZone: 'Australia/Adelaide',
}
export const terms = {
  ...revision,
  windowEnd: 'exclusive',
  exportOption: {
    path: '/electricityContract/solarFeedInTariff/0',
    entitlement: true,
    energyOrigin: true,
  },
} satisfies BillingTerms
export const trace = { intervalMinutes: 720, importWh: [2500, 0], exportWh: [0, 1250] }

if (import.meta.main) {
  const offer = normalise(detail.parse(source))
  const schedule = compileSchedule(offer, day, terms)
  console.log(JSON.stringify({ schedule, bill: bill(schedule, trace) }, null, 2))
}
