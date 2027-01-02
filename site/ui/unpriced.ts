import { words } from '../format.ts'

// Timeline explanations stand alone. Keep the shorter labels in cost details.
const explanations = new Map([
  ['missing-supply', 'The main daily supply charge is missing.'],
  ['missing-circuit-supply', 'The daily charge for the separate circuit is missing.'],
  ['controlled-load', 'The price for the separate circuit is missing.'],
  ['offer-end', 'The offer ends during the comparison year.'],
  ['retailer-end', 'The export credit does not cover the full comparison year.'],
  ['missing-fair-use', 'The shared allowance is unknown.'],
  ['unknown-excess', 'The price above the allowance is unknown.'],
  ['import-limit', 'Demand exceeds your grid import limit.'],
  ['adjusted-imports', 'The variable purchase price is unclear.'],
  ['purchase wholesale', 'Check how wholesale prices affect your purchase rate.'],
  ['purchase adjusted', 'Check how the purchase rate is adjusted.'],
  ['purchase unresolved', 'The purchase rate is unclear.'],
  ['purchase tier reset', 'Check when the purchase tiers reset.'],
  [
    'conflicting free period or hourly cap',
    'The free hours or hourly cap conflict with other offer terms.',
  ],
  ['additional fees unresolved', 'Additional fees are unclear.'],
  ['discount basis or timing unresolved', 'Check how and when the discount applies.'],
  ['circuit structure unresolved', 'Check how the circuits are set up.'],
  ['overnight rate eligibility unresolved', 'Check whether you qualify for the overnight rate.'],
  ['energy-component-only', 'This example covers energy charges only.'],
  ['missing-unit', 'The price unit is missing.'],
  ['demand-charge', 'The demand charge is unclear.'],
  ['revision', 'The example falls outside the verified dates.'],
  ['strategy-example', 'This example covers one day only.'],
  ['dated-example', 'These hours apply only on the listed dates.'],
  ['review-inactive', 'The review is newer than this comparison.'],
  ['equipment', 'This plan does not suit your equipment.'],
])

function explanation(reason: string) {
  const sentence = explanations.get(reason)
  if (sentence) return sentence

  const text = words([reason])
  if (text.startsWith('purchase ')) return 'Check the purchase rates (' + text.slice(9) + ').'
  const capitalised = text.charAt(0).toUpperCase() + text.slice(1)
  return /[.!?]$/.test(text) ? capitalised : capitalised + '.'
}

export function unpricedReasons(reasons: string[]) {
  return [...new Set(reasons.map(explanation))].join(' ')
}
