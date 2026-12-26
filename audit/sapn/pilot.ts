// Private research only. These identifiers and checks pin observations,
// never runnable tariffs. No code under src imports this module.
import assert from 'node:assert/strict'
import { z } from 'zod'
import { hash } from '../../src/ingest/store.ts'
import { parseDetail, type Listing } from '../../src/ingest/source.ts'
import { normalise } from '../../src/offer.ts'
import { compileSchedule } from '../../src/billing/schedule.ts'
import { bill } from '../../src/billing/bill.ts'
import { displayAUD, priceUnits, scale } from '../../src/billing/money.ts'
import { chargeBound, exportBound } from '../../src/opportunities/bounds.ts'
import { profile } from '../../src/profile.ts'
import { household } from '../../examples/opportunities.ts'

export const at = '2026-12-25T00:00:00Z'
// Preserve the hardware used to record the P7 matrix independently of
// the current household examples.
export const home = profile.parse({
  ...household,
  site: { ...household.site, solarPeakW: 8000, smartMeter: true, governmentFit: false },
  battery: { ...household.battery, usableWh: 13500 },
})
export const pins = {
  flat: {
    endpoint: 'future-x',
    planId: 'FXP1125552SRE1@EME',
    lastUpdated: '2026-07-01T00:32:10.439Z',
    sha256: '81fa530e75fbed166a4da67f2edab103e9a7fb81df226bfd29baf0b6cc078fef',
  },
  solarMax: {
    endpoint: 'covau',
    planId: 'COV1117616MRE3@EME',
    lastUpdated: '2026-09-30T14:05:31.090Z',
    sha256: '41a16e063a20cabbc80d9b6f413afa8376d1df9ecb839a18fcc50a7814273025',
  },
  free4: {
    endpoint: 'ovo-energy',
    planId: 'OVO704475MRE26@EME',
    lastUpdated: '2026-09-30T14:07:42.209Z',
    sha256: '5970c257a749fe0f467a61605d4205efe5352a44caab4bcef22e94ff58d4216b',
  },
  zeroHero: {
    endpoint: 'globird',
    planId: 'GLO1127666MRE2@EME',
    lastUpdated: '2026-07-03T07:56:29.600Z',
    sha256: '2d0d4b5a81a68282d4aec9f7df1f98c9d2e02789fc2c498a0fce320ca26cd112',
  },
} as const

type Pilot = keyof typeof pins

// Validate bytes and listing separately. An ID match cannot make a changed
// response eligible for the old review, even if the revision timestamp survived.
export function verifyCapture(id: Pilot, listing: Listing & { endpoint: string }, raw: Buffer) {
  const pin = pins[id]
  assert.equal(listing.endpoint, pin.endpoint, 'Wrong source')
  assert.equal(listing.planId, pin.planId, 'Wrong plan')
  assert.equal(listing.lastUpdated, pin.lastUpdated, 'Revision changed')
  assert.equal(hash(raw), pin.sha256, 'Capture changed')
  const data = parseDetail(raw, listing)
  assert.equal(data.customerType, 'RESIDENTIAL')
  assert.equal(data.fuelType, 'ELECTRICITY')
  const { constraints: c } = normalise(data)
  assert.ok(c.includedPostcodes?.includes(home.site.postcode))
  assert.ok(c.excludedPostcodes && !c.excludedPostcodes.includes(home.site.postcode))
  assert.ok(c.distributors?.includes(home.site.distributor!))
  assert.ok(c.meterTypes?.includes(home.site.meterType!))
  assert.ok(c.effectiveFrom && Date.parse(c.effectiveFrom) <= Date.parse(at))
  assert.ok(c.effectiveTo === null || Date.parse(c.effectiveTo) > Date.parse(at))
  return data
}

// One fixed-flow component check, never a candidate for dispatch. Only the
// verified Future X detail is passed here. The source fee hold must survive.
export function checkFlat(listing: Listing & { endpoint: string }, raw: Buffer) {
  const data = verifyCapture('flat', listing, raw)
  // CDR v3 EnergyPlanTariffPeriodV2 defaults a missing singleRate unit to KWH.
  // Supply this only on the private copy used by the arithmetic check.
  const adjusted = structuredClone(data)
  const period = adjusted.electricityContract.tariffPeriod[0]!
  const single = z
    .looseObject({
      period: z.literal('P1D'),
      rates: z.tuple([z.strictObject({ unitPrice: z.literal('0.38100273') })]),
    })
    .parse(period['singleRate'])
  period['singleRate'] = { ...single, rates: [{ ...single.rates[0], measureUnit: 'KWH' }] }
  const schedule = compileSchedule(
    normalise(adjusted),
    {
      start: '2026-12-25T13:30:00Z',
      end: '2026-12-26T13:30:00Z',
      timeZone: home.site.timeZone,
    },
    {
      brand: data.brand,
      planId: data.planId,
      lastUpdated: data.lastUpdated,
      windowEnd: null,
      exportOption: 'disabled',
    },
  )
  const result = bill(schedule, { intervalMinutes: 1440, importWh: [4000], exportWh: [0] })
  assert.deepEqual(
    result.blockers.map((b) => b.path),
    ['/electricityContract/fees'],
  )
  assert.equal(result.totalAUD, null)
  assert.equal(result.supplyAUD, '1.63682909')
  assert.equal(result.importAUD, '1.52401092')
  const subtotal = priceUnits(result.supplyAUD)! + priceUnits(result.importAUD)!
  // Independently reconcile the two rounded GST-inclusive EME headline
  // figures in cents, without using them as the underlying tariff.
  assert.equal(displayAUD(priceUnits(result.supplyAUD)! * 110n, scale, 2), '180.05')
  assert.equal(displayAUD(priceUnits(single.rates[0].unitPrice)! * 110n, scale, 2), '41.91')
  const incGST = displayAUD(subtotal * 11n, scale * 10n, 2)
  assert.equal(incGST, '3.48')
  return {
    supplyAUD: result.supplyAUD,
    importAUD: result.importAUD,
    subtotalExGST: displayAUD(subtotal, scale, 12),
    subtotalWithAssumedGST: incGST,
    totalAUD: result.totalAUD,
  }
}

// Independent hardware questions only. No contract permission, tariff clock,
// paid volume, pricing or eligibility enters these calculations.
export function physicalCeilings(minutes: 180 | 240) {
  const battery = home.battery!
  const charge = (houseImportW: number) =>
    chargeBound(
      home.site,
      battery,
      {
        startWh: battery.reserveWh,
        inverterAvailableW: 5000,
        houseImportW,
      },
      'uncapped',
      minutes,
    )
  const sale = exportBound(
    home.site,
    battery,
    {
      startWh: battery.usableWh,
      inverterAvailableW: 5000,
      netLoadW: 500,
    },
    'uncapped',
    minutes,
  )
  const ordinary = charge(1000)
  const heating = charge(3700)
  assert.equal(ordinary.status, 'bounded')
  assert.equal(heating.status, 'bounded')
  assert.equal(sale.status, 'bounded')
  return {
    minutes,
    chargerWh: ordinary.wh,
    heatingChargerWh: heating.wh,
    independentExportWh: sale.wh,
  }
}

// Only for the two daytime SolarMax windows in this pinned sample. Convert
// each boundary independently and show both interpretations for review.
export function clockAlternatives(date: string, startTime: string, endTime: string) {
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone: home.site.timeZone,
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
  })
  const local = (time: string) => format.format(new Date(date + 'T' + time + ':00+10:00'))
  return {
    date,
    ifFixedAEST: [local(startTime), local(endTime)],
    ifSiteLocal: [startTime, endTime],
  }
}
