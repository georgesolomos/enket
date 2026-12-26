// All terms and weather cases are synthetic. No historical flows required.
import home from './home.json' with { type: 'json' }
import { source, terms, day, rate } from './billing.ts'
import { detail } from '../src/ingest/source.ts'
import { normalise } from '../src/offer.ts'
import { assessDay, type OpportunityTerms } from '../src/opportunities/day.ts'
import { compareRefill, compareShortfall } from '../src/opportunities/compare.ts'

export const household = {
  ...home,
  site: { ...home.site, meterType: 'Type 4', importLimitW: 6000, totalInverterW: 5000 },
}
const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const span = (startTime: string, endTime: string) => ({ days, startTime, endTime })
export const band = (start: string, end: string, amount: string) => ({
  timeOfUse: [span(start, end)],
  rates: [rate(amount)],
})
const priceForExport = (start: string, end: string, amount: string) => ({
  timeVariations: [span(start, end)],
  rates: [rate(amount)],
})
const planId = 'free-afternoon'
export const period = {
  dailySupplyCharge: '1.10',
  dailySupplyChargeType: 'SINGLE',
  startDate: '01-01',
  endDate: '12-31',
  rateBlockUType: 'timeOfUseRates',
  timeOfUseRates: [
    band('00:00', '11:00', '0.40'),
    band('11:00', '14:00', '0'),
    band('14:00', '24:00', '0.40'),
  ],
}
export const example = {
  ...source,
  planId,
  displayName: 'Free afternoon',
  geography: { includedPostcodes: ['5000'], distributors: ['SA Power Networks'] },
  electricityContract: {
    timeZone: 'LOCAL',
    meterTypes: ['Type 4'],
    tariffPeriod: [period],
    solarFeedInTariff: [
      {
        tariffUType: 'timeVaryingTariffs',
        timeVaryingTariffs: [
          priceForExport('00:00', '17:00', '0.02'),
          priceForExport('17:00', '21:00', '0.28'),
          priceForExport('21:00', '24:00', '0.02'),
        ],
      },
    ],
  },
}
export const plan = normalise(detail.parse(example))
export const assumptions = {
  billing: { ...terms, planId },
  requirements: { retailerControl: 'none', requiredOperation: 'none' },
  charge: { permitted: true, operation: 'scheduled', dailyWh: 12000 },
  export: {
    permitted: true,
    operation: 'scheduled',
    dailyWh: 30000,
    ratePath: '/electricityContract/solarFeedInTariff/0/timeVaryingTariffs/1/rates/0',
  },
} satisfies OpportunityTerms

const july = { ...day, start: '2026-07-11T14:30:00Z', end: '2026-07-12T14:30:00Z' }
export const winter = {
  label: 'Winter',
  charge: { startWh: 2000, inverterAvailableW: 5000, houseImportW: 1000 },
  export: { startWh: 2000, inverterAvailableW: 5000, netLoadW: 500 },
}
export const demand = {
  shortfallWh: 4000,
  durationMinutes: 240,
  inverterAvailableW: 5000,
  candidateAUDPerKWh: '0.40',
  alternativeAUDPerKWh: '0.30',
  extraDailyAUD: '0',
  alternativeWindowAUDPerKWh: 'exclude',
}
export const cases = [
  {
    range: day,
    later: { ...demand, shortfallWh: 0 },
    caseDay: {
      label: 'Sunny summer',
      charge: { ...winter.charge, startWh: household.battery.usableWh, houseImportW: 0 },
      export: { ...winter.export, startWh: household.battery.usableWh },
    },
  },
  { range: july, later: demand, caseDay: winter },
  {
    range: july,
    later: demand,
    caseDay: {
      ...winter,
      label: 'Cloudy winter with midday heating',
      charge: { ...winter.charge, houseImportW: 3700 },
    },
  },
]

if (import.meta.main) {
  const results = cases.map(({ range, later, caseDay }) => {
    const assessment = assessDay(plan, household, range, assumptions, caseDay)
    const { alternatives } = assessment
    const comparison = compareShortfall(assessment, later)
    return {
      day: caseDay.label,
      screen: assessment.screen.status,
      freeCharging: alternatives?.charge,
      laterLoadOnly: comparison,
      includingMiddayHouseholdUse: compareShortfall(assessment, {
        ...later,
        alternativeWindowAUDPerKWh: '0.30',
      }),
      separateExportCase: alternatives?.export,
      refill:
        alternatives?.export.status === 'bounded' && alternatives.export.wh
          ? compareRefill(assessment, '0.30')
          : null,
    }
  })
  console.log(JSON.stringify(results, null, 2))
}
