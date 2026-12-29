// Limit the decision to membership language. A requirement for equipment or
// payment elsewhere in the field need not contradict reviewed self-scheduling.
function wording({ statement }: { statement: string }) {
  return statement
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\bvirtual power plant\b(?: \(vpp\))?/g, 'vpp')
    .replace(/\badd on\b/g, 'add-on')
    .replace(
      /\b(?:not required to|do not have to|don't have to) (?:join|enrol in|participate in) (?:the |our |a )?vpp\b/g,
      'optional vpp',
    )
    .replace(/\bnot (?:required|mandatory|compulsory)\b/g, 'optional')
    .replace(
      /\b(?:non[- ]?optional|not optional|not voluntary|compulsory|mandatory)\b/g,
      'required',
    )
}

function compulsory(text: string) {
  const obligation =
    /\b(?:must|have to|need to|required to) (?:also )?(?:join|enrol in|participate in|sign up for|be enrolled in|be a member of) (?:(?:a|the|our|optional) )*(?:vpp|it)\b/
  const before =
    /\brequired (?:participation in |membership of |enrolment in )?(?:the |our |a )?vpp\b/
  const after =
    /\b(?:vpp(?: add-on)?|participation|enrolment|membership|joining|it) (?:is |remains |will be )?(?:now |also )?required\b/
  return (
    obligation.test(text) ||
    before.test(text) ||
    after.test(text) ||
    /\b(?:but|and) (?:is )?required\b/.test(text)
  )
}

// Account for each reference. Availability of an add-on can establish a
// choice. An optional reward alone says nothing about joining the scheme.
function optionalOnly(text: string) {
  const rest = text
    .replace(/\bvpp add-on that allows customers to participate in the vpp\b/g, '')
    .replace(/\bvpp add-on (?:is )?available\b/g, '')
    .replace(
      /\bvpp(?: add-on)?(?: participation| enrolment| membership)? is (?:optional|voluntary)\b/g,
      '',
    )
    .replace(/\boptional vpp(?: add-on| participation| enrolment| membership|(?=[.,;!]|$))\b/g, '')
  if (rest === text) return false
  return !/\bvpp\b/.test(rest.replace(/\bvpp services agreement terms apply\b/g, ''))
}

/** Flag a new obligation against a scoped optional finding for re-review.
 * Otherwise a bare VPP label still implies a possible requirement. */
export function classifyVpp(
  review: { reason: string } | null,
  mentions: { path: string; statement: string }[],
) {
  const statements = mentions.map(wording)
  const obligation = statements.some(compulsory)
  if (review && obligation)
    return {
      participation: 'assumed-required' as const,
      basis: 'vpp-label' as const,
      conflict: 'review-contradicted' as const,
    }
  if (review)
    return { participation: 'optional' as const, basis: 'manual' as const, reason: review.reason }
  if (!mentions.length) return { participation: 'not-indicated' as const }
  if (!obligation && statements.every(optionalOnly))
    return { participation: 'optional' as const, basis: 'offer-text' as const }
  return { participation: 'assumed-required' as const, basis: 'vpp-label' as const }
}
