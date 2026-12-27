// Historical Adelaide access reviews only. Matching a row grants neither
// selection nor tier order. Check enrolment separately from equipment.
const equipment = ['solar', 'battery', 'smart-meter'] as const
const ev = [...equipment, 'ev'] as const
const closedEV = [...ev, 'existing-customer'] as const
const revisions = [
  ['FP11199378MRE1@EME', '2026-09-30T14:05:50.178Z', 'flow-4free', 'TIME_OF_USE', equipment],
  ['FP11199048MRE2@EME', '2026-11-25T01:00:32.614Z', 'happy-hour', 'TIME_OF_USE', equipment],
  ['FP11199047MRE2@EME', '2026-11-25T01:00:32.378Z', 'happy-hour', 'SINGLE_RATE', equipment],
  ['FP11199377MRE1@EME', '2026-09-30T14:05:49.555Z', 'flow-4free', 'TIME_OF_USE', ev],
  ['FP11199062MRE2@EME', '2026-11-25T01:00:32.476Z', 'happy-hour', 'TIME_OF_USE', closedEV],
  ['FP11199061MRE2@EME', '2026-11-25T01:00:32.214Z', 'happy-hour', 'SINGLE_RATE', closedEV],
] as const

export function adjustedAccess(v: {
  planId: string
  lastUpdated: string
  family: string
  usage: string
}) {
  const [row, duplicate] = revisions.filter(
    ([id, updated]) => v.planId === id && v.lastUpdated === updated,
  )
  if (!row || duplicate) return undefined
  const [, , family, usage, requirements] = row
  return v.family === family && v.usage === usage ? requirements : undefined
}
