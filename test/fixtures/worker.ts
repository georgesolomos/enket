import { after } from '../../examples/reset.ts'

export const home = { postcode: '6100', solar: true, battery: true }
export const query = { home, at: after.generatedAt }
export const slow = '2026-12-28T23:59:59.999Z'
const visit = { query, refresh: false }
const invalid = { ...home, reserveKWh: 33 }

// Each case must fail even with a compatible file in memory.
export const malformed = [
  ['null message', null],
  ['absent visit', {}],
  ['unexpected envelope field', { staticVisit: visit, note: 'private-marker' }],
  ['unexpected visit field', { staticVisit: { ...visit, note: 'private-marker' } }],
  ['missing flag', { staticVisit: { query } }],
  ['string flag', { staticVisit: { query, refresh: 'false' } }],
  [
    'partial confirmation',
    { staticVisit: { ...visit, choice: { distributor: 'Example network' } } },
  ],
  ['invalid edit', { staticVisit: { ...visit, query: { ...query, home: invalid } } }],
  ['invalid refresh', { staticVisit: { refresh: true, query: { ...query, home: invalid } } }],
  [
    'negative threshold',
    { staticVisit: { refresh: true, query: { ...query, closeThresholdAUD: -1 } } },
  ],
  ['invalid time', { staticVisit: { ...visit, query: { ...query, at: 'private-marker' } } }],
  ['invalid on slow clock', { staticVisit: { ...visit, query: { at: slow, home: invalid } } }],
  [
    'invalid outside coverage',
    { staticVisit: { ...visit, query: { ...query, home: { ...invalid, postcode: '9999' } } } },
  ],
] as const
