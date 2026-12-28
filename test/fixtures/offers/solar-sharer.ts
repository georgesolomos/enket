import { dailyOffer } from './daily.ts'

// Full-capture reviews of the reduced examples only. The SA replay uses
// independently reviewed archive pins. No review is computed at build time.
const revisions = {
  agl: [
    'AGL1123054SRE3@EME',
    '2026-12-09T04:45:15.807Z',
    0,
    'b5dabcd7bc786a4052933a3cca82de014750f64384531d895a7c1d710bb89ec8',
  ],
  aglSingle: [
    'AGL1175154SRE3@EME',
    '2026-12-09T04:45:24.748Z',
    1,
    '23eb461a7c59cc818ed4cbf2b04aa3673cb9c96a2110aae559e5201339207bc3',
  ],
  aglTimed: [
    'AGL1175153SRE3@EME',
    '2026-12-09T04:45:16.492Z',
    3,
    '3e8dc20a05331e86baac48ce37ad5cb8cd6e7dd91682b0fca3bd6bb70d3d61e1',
  ],
  ovo: [
    'OVO1110158SRE3@EME',
    '2026-06-30T23:13:30.989Z',
    0,
    'e685fc7757440d550cc5b3629683b8f9e74869315a52f8c3a25e99d6d8f946b7',
  ],
  ovoSingle: [
    'OVO1110157SRE3@EME',
    '2026-06-30T23:13:30.896Z',
    1,
    '47937c7b5094c29fe07c288c2a9b39d55a129a1cdd0f8fe8771c5ba01b5bbad5',
  ],
} as const

export function solarSharer(name: keyof typeof revisions) {
  const [planId, lastUpdated, blocks, review] = revisions[name]
  const agl = name === 'agl' || name === 'aglSingle' || name === 'aglTimed'
  const offer = dailyOffer({
    endpoint: agl ? 'agl' : 'ovo-energy',
    planId,
    lastUpdated,
    blocks,
    start: agl ? '2026-12-09' : '2026-07-01',
    tail: '0.178756',
    ...(name === 'ovoSingle' && {
      circuitDates: { startDate: '2023-07-01', endDate: '2024-06-30' },
    }),
  })
  const c = offer.electricityContract
  const rates = c.tariffPeriod[0]!.timeOfUseRates
  if (agl) {
    for (const band of rates) band.period = 'P1Y'
    c.incentives = [{ description: 'Noon to 3 pm, reasonable use 24 kWh per day.' }]
    if (!blocks)
      Object.assign(c, {
        solarFeedInTariff: [
          {
            payerType: 'RETAILER',
            scheme: 'OTHER',
            tariffUType: 'singleTariff',
            singleTariff: { period: 'P1Y', rates: [{ measureUnit: 'KWH', unitPrice: '0.00' }] },
          },
        ],
      })
  } else {
    c.meterTypes.unshift('Type 5')
    rates[0]!.rates = [{ measureUnit: 'KWH', unitPrice: '0.00' }]
  }
  offer.selection.solarSharerSha256 = review
  return offer
}
