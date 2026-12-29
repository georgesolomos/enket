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

function compulsory({ statement }: { statement: string }) {
  const clause = statement
    .toLowerCase()
    .replace(/virtual power plant/g, 'vpp')
    .replace(/\s+/g, ' ')
    .replace(/not required/g, 'optional')
  return /\b(?:must|required|compulsory|mandatory|non[- ]optional|not optional)\b.{0,80}\bvpp\b|\bvpp\b.{0,60}\b(?:required|compulsory|mandatory|not optional)\b/.test(
    clause,
  )
}

/** Flag a new obligation against a scoped optional finding for re-review.
 * Otherwise a bare VPP label still implies a possible requirement. */
export function classifyVpp(
  review: { reason: string } | null,
  mentions: { path: string; statement: string }[],
) {
  if (review && mentions.some(compulsory))
    return {
      participation: 'assumed-required' as const,
      basis: 'vpp-label' as const,
      conflict: 'review-contradicted' as const,
    }
  if (review)
    return { participation: 'optional' as const, basis: 'manual' as const, reason: review.reason }
  if (!mentions.length) return { participation: 'not-indicated' as const }
  if (mentions.every((m) => optionalOnly(m.statement)))
    return { participation: 'optional' as const, basis: 'offer-text' as const }
  return { participation: 'assumed-required' as const, basis: 'vpp-label' as const }
}
