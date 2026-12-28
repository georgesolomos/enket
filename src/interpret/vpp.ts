import type { Detail } from '../ingest/source.ts'

// Owner-confirmed product fact for standard residential ZEROHERO.
// https://www.globirdenergy.com.au/join-vpp/ and /energy-saver/battery/
// The Adelaide IDs also identify the product in reduced records without its title.
// No rate, reward eligibility, household consent or dispatch right follows.
function standardZerohero(d: Detail) {
  if (d.brand !== 'globird' || d.customerType !== 'RESIDENTIAL' || d.fuelType !== 'ELECTRICITY')
    return false
  if (d.planId === 'GLO1127666MRE2@EME' || d.planId === 'GLO1127667MRE2@EME') return true
  const name = d.displayName.trim().replace(/\s+/g, ' ')
  return /^(?:globird )?zerohero(?: vpp)?(?: residential(?: \(flexible rate(?: ctl| with cl)? ?\)(?:-| ).+)?)?$/i.test(
    name,
  )
}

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

/**
 * Use the reviewed standard ZEROHERO exception first. Otherwise treat an unexplained VPP
 * mention as a possible requirement unless all references support optional participation.
 * Silence leaves participation unspecified.
 */
export function classifyVpp(d: Detail, mentions: { path: string; statement: string }[]) {
  if (standardZerohero(d))
    return {
      participation: 'optional' as const,
      basis: 'manual' as const,
      reason:
        'GloBird confirms ZEROHERO works without joining its VPP. Sign-up requires a consent checkbox. Connection requires separate inverter details.',
    }
  if (!mentions.length) return { participation: 'not-indicated' as const }
  if (mentions.every((m) => optionalOnly(m.statement)))
    return { participation: 'optional' as const, basis: 'offer-text' as const }
  return { participation: 'assumed-required' as const, basis: 'vpp-label' as const }
}
