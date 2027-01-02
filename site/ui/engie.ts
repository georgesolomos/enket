import type { Row } from '../model.ts'

// Ausgrid market offers reviewed in audit/market/switching.md, 1 Jan 2027.
// The counter payment condition belongs to this Everyday revision only.
const reviewed = [
  ['ENG1229676MRE1@EME', '2026-12-22T14:05:26.165Z'],
  ['ENG1229265MRE2@EME', '2026-12-22T14:06:01.013Z'],
  ['ENG1229177MRE2@EME', '2026-12-22T14:05:49.920Z'],
] as const

function terms(facts: Row['facts'], green: boolean) {
  if (facts.kind !== 'recurring' || !facts.automatic || facts.controlledLoad) return
  if (facts.automatic.greenDaily !== (green ? '0.1428' : undefined)) return
  const { key, name, planId, sha256, observedAt, lastUpdated, checks, ...contract } = facts
  const common = checks.filter(
    (check) =>
      !green ||
      ![
        'Includes 14.28¢ a day for 100% GreenPower (including GST).',
        'incentives and extra conditional credits excluded',
      ].includes(check),
  )
  return JSON.stringify({
    ...contract,
    automatic: { ...facts.automatic, greenDaily: undefined },
    checks: common,
  })
}

// Keep original keys, order, and actions. Any other tariff or revision
// remains independent even when the annual estimate happens to tie.
export function engieVersions<T extends Pick<Row, 'facts' | 'blocks' | 'annualAUD'>>(rows: T[]) {
  const offers = reviewed.map(([id, updated]) =>
    rows.filter(
      ({ facts: f }) =>
        f.endpoint === 'engie' &&
        f.distributor === 'Ausgrid' &&
        f.offerType === 'MARKET' &&
        f.planId === id &&
        f.lastUpdated === updated,
    ),
  )
  if (!offers.every((group) => group.length === 1)) return
  const versions = offers.flat()
  if (versions.some((row) => row.blocks.length || row.annualAUD.status !== 'indicative')) return
  const base = terms(versions[0]!.facts, false)
  if (!base || versions.slice(1).some((row) => terms(row.facts, true) !== base)) return
  return versions
}
