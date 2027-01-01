import type { Detail } from '../ingest/source.ts'

// Private interpretation of the original residential market records only.
// Owner confirmation and retailer guidance checked 2026-12-29, audit/regional/comparison.md#vpp-refusal.
// A refreshed listing must be matched to new evidence before projection.
const reviews = [
  [
    'GLO1127666MRE2@EME',
    '2026-07-03T07:56:29.600Z',
    'ZEROHERO VPP Residential (Flexible Rate)-SAPN',
  ],
  [
    'GLO1127667MRE2@EME',
    '2026-07-03T07:57:15.594Z',
    'ZEROHERO VPP Residential (Flexible Rate CTL)-SAPN',
  ],
  [
    'GLO764993MR@VEC',
    '2026-07-01T02:34:56Z',
    'GloBird  ZEROHERO Residential (Flexible Rate ) Citipower',
  ],
  [
    'GLO764992MR@VEC',
    '2026-07-01T02:34:55Z',
    'GloBird  ZEROHERO Residential (Flexible Rate  With CL) Citipower',
  ],
  [
    'GLO764990MR@VEC',
    '2026-07-01T02:34:55Z',
    'GloBird  ZEROHERO Residential (Flexible Rate With CL) AusNet Services (electricity)',
  ],
  [
    'GLO764996MR@VEC',
    '2026-07-01T02:34:56Z',
    'GloBird  ZEROHERO Residential (Flexible Rate With CL) Powercor',
  ],
  [
    'GLO764991MR@VEC',
    '2026-07-01T02:34:55Z',
    'GloBird  ZEROHERO Residential (Flexible Rate) AusNet Services (electricity)',
  ],
]

/** Supply a participation finding only. It establishes no eligibility or dispatch right. */
export function participationReview(d: Detail) {
  if (
    d.brand !== 'globird' ||
    d.customerType !== 'RESIDENTIAL' ||
    d.fuelType !== 'ELECTRICITY' ||
    d['type'] !== 'MARKET'
  )
    return null
  // The shorter title is accepted only for the two SAPN records.
  // It never substitutes for the exact plan ID and revision timestamp.
  const reviewed = reviews.some(([id, updated, title]) => {
    if (id !== d.planId || updated !== d.lastUpdated) return false
    if (title === d.displayName) return true
    return title?.endsWith('-SAPN') && d.displayName === 'ZEROHERO VPP Residential'
  })
  if (!reviewed) return null
  return {
    reason:
      'GloBird confirms ZEROHERO works without joining its VPP. Sign-up requires a consent checkbox. Connection requires separate inverter details.',
  }
}
