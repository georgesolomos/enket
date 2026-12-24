import type { Detail } from '../ingest/source.ts'

// Comparison assumptions only. Never infer reward eligibility or dispatch rights.
const exceptions = [
  {
    brand: 'globird',
    planId: 'GLO1127666MRE2@EME',
    lastUpdated: '2026-07-03T07:56:29.600Z',
    reason:
      'A ZEROHERO customer reports using the plan without VPP enrolment. Confirm availability for new customers.',
  },
]

// One field can describe both compulsory membership and an optional bonus.
// Account for each reference. A bare reference still defaults to required.
function optionalOnly(statement: string) {
  const text = statement
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\bvirtual power plant\b(?: \(vpp\))?/g, 'vpp')
  const optional =
    /\b(?:optional vpp|vpp (?:add[- ]on|(?:(?:participation|enrolment|membership) )?is (?:optional|not required)))\b/g
  const rest = text.replace(optional, '')
  if (rest === text) return false
  if (
    /\b(?:non[- ]?optional|not optional|compulsory|mandatory|required) vpp\b/.test(text) ||
    /\b(?:must|required to) (?:join|enrol in|participate in) (?:the |our )?vpp\b/.test(text) ||
    /\bvpp add[- ]on is (?:required|mandatory|compulsory|not optional)\b/.test(text)
  )
    return false
  // These explanatory references accompany add-ons in the discovery sample.
  const other = rest.replace(
    /\b(?:allows customers to participate in the vpp|vpp services agreement terms apply)\b/g,
    '',
  )
  return !/\bvpp\b/.test(other)
}

export function classifyVpp(d: Detail, mentions: { path: string; statement: string }[]) {
  if (!mentions.length) return { participation: 'not-indicated' as const }
  const exception = exceptions.find(
    (x) => x.brand === d.brand && x.planId === d.planId && x.lastUpdated === d.lastUpdated,
  )
  if (exception)
    return {
      participation: 'optional' as const,
      basis: 'manual' as const,
      reason: exception.reason,
    }
  if (mentions.every((m) => optionalOnly(m.statement)))
    return { participation: 'optional' as const, basis: 'offer-text' as const }
  return { participation: 'assumed-required' as const, basis: 'vpp-label' as const }
}
