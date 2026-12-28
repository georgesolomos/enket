// Original five reduced offers. The correction is a separate test input.
import { observe, creditTarget, type CreditCorrection } from '../../src/ingest/credits.ts'
import { buildCatalogue, type Selection } from '../../src/ingest/catalogue.ts'
import { at } from './home.ts'
import { area, band } from './tariff.ts'
import { input } from './catalogue.ts'

const stale = { startDate: '2023-07-01', endDate: '2024-06-30' }
function credit(payerType: string, scheme: string, unitPrice: string) {
  return {
    payerType,
    scheme,
    tariffUType: 'singleTariff',
    singleTariff: { period: 'P1Y', rates: [{ unitPrice, measureUnit: 'KWH' }] },
  }
}
function free4(
  id: string,
  time: string,
  supply: string,
  { controlledLoad, shoulder }: { controlledLoad: boolean; shoulder: boolean },
) {
  const scope = {
    ...area,
    endpoint: 'ovo-energy',
    planId: id,
    lastUpdated: '2026-09-30T' + time + 'Z',
  }
  const selection: Selection = {
    scope,
    family: 'free4',
    controlledLoad,
    fairUseExampleKWh: 24,
  }
  return {
    selection,
    type: 'MARKET',
    effectiveFrom: '2026-10-01T00:00:00.000Z',
    displayName: 'The Free 4 Plan',
    electricityContract: {
      pricingModel: controlledLoad ? 'TIME_OF_USE_CONT_LOAD' : 'TIME_OF_USE',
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
      controlledLoad: controlledLoad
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
    free4('OVO704473MRE26@EME', '14:07:51.065', '1.8823', {
      controlledLoad: false,
      shoulder: false,
    }),
    free4('OVO704474MRE26@EME', '14:07:45.942', '1.882', { controlledLoad: true, shoulder: false }),
    free4('OVO704475MRE26@EME', '14:07:42.209', '1.8823', {
      controlledLoad: false,
      shoulder: true,
    }),
    free4('OVO704476MRE26@EME', '14:07:42.394', '1.8817', { controlledLoad: true, shoulder: true }),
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
export function createCorrection(
  reviewed: readonly ReturnType<typeof free4>[] = versions(),
): CreditCorrection {
  return {
    id: 'exercise-only',
    targets: reviewed.map((v) => creditTarget(observe(input(v).capture, area))),
    value: { basis: 'corrected', audPerKWh: '0.01', gst: 'excluded', applies: 'revision' },
  }
}
export function pilot(active: CreditCorrection[] = []) {
  return buildCatalogue(at, [...versions(), anytime()].map(input), active)
}
