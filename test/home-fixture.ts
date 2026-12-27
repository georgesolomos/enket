// Reduced structured fields only. No responses, wording, reviews or household files.
import { hash } from '../src/ingest/store.ts'
import type { Capture, CreditCorrection } from '../src/ingest/credits.ts'
import { buildCatalogue, type Selection } from '../src/ingest/catalogue.ts'

export const at = '2026-12-26T05:17:00Z'
export const area = { postcode: '5000', distributor: 'SA Power Networks' }
const stale = { startDate: '2023-07-01', endDate: '2024-06-30' }
const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
export function band(unitPrice: string, ...windows: string[]) {
  return {
    period: 'P1D',
    rates: [{ unitPrice, measureUnit: 'KWH' }],
    timeOfUse: windows.map((w) => ({
      days: [...days],
      startTime: w.slice(0, 5),
      endTime: w.slice(6),
    })),
  }
}
function credit(payerType: string, scheme: string, unitPrice: string) {
  return {
    payerType,
    scheme,
    tariffUType: 'singleTariff',
    singleTariff: { period: 'P1Y', rates: [{ unitPrice, measureUnit: 'KWH' }] },
  }
}
function free4(id: string, time: string, supply: string, controlled: boolean, shoulder: boolean) {
  const scope = {
    ...area,
    endpoint: 'ovo-energy',
    planId: id,
    lastUpdated: '2026-09-30T' + time + 'Z',
  }
  const selection: Selection = {
    scope,
    family: 'free4',
    controlledLoad: controlled,
    fairUseExampleKWh: 24,
  }
  return {
    selection,
    type: 'MARKET',
    effectiveFrom: '2026-10-01T00:00:00.000Z',
    displayName: 'The Free 4 Plan',
    electricityContract: {
      pricingModel: controlled ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
      meterTypes: ['Type 4'],
      timeZone: 'LOCAL',
      tariffPeriod: [
        {
          startDate: '07-01',
          endDate: '06-30',
          dailySupplyCharge: supply,
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'timeOfUseRates',
          timeOfUseRates: [
            ...(shoulder
              ? [
                  band('0.5111', '06:00-09:59', '16:00-23:59'),
                  band('0.1549', '10:00-10:59', '15:00-15:59'),
                  band('0.2959', '00:00-05:59'),
                ]
              : [band('0.381', '00:00-10:59', '15:00-23:59')]),
            band('0.00', '11:00-14:59'),
          ],
        },
      ],
      controlledLoad: controlled
        ? [
            {
              ...stale,
              rateBlockUType: 'singleRate',
              singleRate: {
                period: 'P1D',
                rates: [{ unitPrice: '0.2022', measureUnit: 'KWH' }],
                dailySupplyCharge: '0.00',
              },
            },
          ]
        : undefined,
      solarFeedInTariff: [
        { ...stale, ...credit('RETAILER', 'OTHER', '0.01') },
        { ...stale, ...credit('GOVERNMENT', 'PREMIUM', '0.44') },
      ],
    },
  }
}
export function versions() {
  return [
    free4('OVO704473MRE26@EME', '14:07:51.065', '1.8823', false, false),
    free4('OVO704474MRE26@EME', '14:07:45.942', '1.882', true, false),
    free4('OVO704475MRE26@EME', '14:07:42.209', '1.8823', false, true),
    free4('OVO704476MRE26@EME', '14:07:42.394', '1.8817', true, true),
  ] as const
}
export function anytime() {
  const scope = {
    ...area,
    endpoint: 'future-x',
    planId: 'FXP1125552SRE1@EME',
    lastUpdated: '2026-07-01T00:32:10.439Z',
  }
  const selection: Selection = {
    scope,
    family: 'anytime',
    controlledLoad: false,
    fairUseExampleKWh: null,
  }
  return {
    selection,
    type: 'STANDING',
    displayName: 'SAPN - RESI Anytime FY27',
    effectiveFrom: '2026-07-01T00:00:00.000Z',
    effectiveTo: '2027-06-30T00:00:00.000Z',
    electricityContract: {
      pricingModel: 'SINGLE_RATE',
      meterTypes: ['Type 4', 'Type 4a', 'Type 5', 'Type 6'],
      timeZone: 'LOCAL',
      tariffPeriod: [
        {
          startDate: '07-01',
          endDate: '06-30',
          dailySupplyCharge: '1.63682909',
          dailySupplyChargeType: 'SINGLE',
          rateBlockUType: 'singleRate',
          singleRate: { period: 'P1D', rates: [{ unitPrice: '0.38100273' }] },
        },
      ],
      solarFeedInTariff: [credit('RETAILER', 'OTHER', '0.03')],
    },
  }
}
export function input({
  selection,
  ...fields
}: {
  selection: Selection
  displayName: string
  electricityContract: object
  type: string
  effectiveFrom: string
}) {
  const { endpoint, planId, lastUpdated } = selection.scope
  const listing = {
    brand: endpoint,
    planId,
    lastUpdated,
    customerType: 'RESIDENTIAL',
    fuelType: 'ELECTRICITY',
    displayName: fields.displayName,
  }
  const geography = { includedPostcodes: ['5000'], distributors: [area.distributor] }
  const raw = Buffer.from(JSON.stringify({ data: { ...fields, ...listing, geography } }))
  const capture: Capture = {
    endpoint,
    listing: { ...listing, type: fields.type, effectiveFrom: fields.effectiveFrom, geography },
    raw,
    sha256: hash(raw),
  }
  return { capture, selection }
}
export const correction: CreditCorrection = {
  id: 'exercise-only',
  targets: versions().map((v) => v.selection.scope),
  value: { basis: 'corrected', audPerKWh: '0.01', gst: 'excluded', applies: 'revision' },
}
export function pilot(active: CreditCorrection[] = []) {
  return buildCatalogue(at, [...versions(), anytime()].map(input), active)
}
