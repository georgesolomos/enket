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

export function classifyVpp(d: Detail, mentions: { path: string; statement: string }[]) {
  if (!mentions.length) return { participation: 'not-indicated' as const }
  const exception = exceptions.find(
    (x) => x.brand === d.brand && x.planId === d.planId && x.lastUpdated === d.lastUpdated,
  )
  if (exception)
    return { participation: 'optional' as const, basis: 'manual' as const, reason: exception.reason }
  const addOnOnly = mentions.every((m) =>
    /\b(?:vpp|virtual power plant)(?: \(vpp\))? (?:add[- ]on|(?:participation |enrolment )?is (?:optional|not required))\b|\boptional (?:vpp|virtual power plant)\b/i.test(
      m.statement,
    ),
  )
  if (addOnOnly) return { participation: 'optional' as const, basis: 'offer-text' as const }
  return { participation: 'assumed-required' as const, basis: 'vpp-label' as const }
}
