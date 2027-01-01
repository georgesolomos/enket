import type { Recurring } from '../national/terms.ts'

// Owner-approved 1 January 2027. OVO's pricing table links these SA
// base IDs and matches the import and supply charges. The feed's
// 2023–24 dates predate both revisions. See audit/market/ovo-ev.md.
// Each digest includes the full source geography and contract.
const reviewed = [
  {
    id: 'OVO723748MRE23@EME',
    updated: '2026-09-30T14:07:54.770Z',
    digest: 'ad2579967da93659102191e41264242beca3923cf5619e4f1ceb64535ddf9b7e',
  },
  {
    id: 'OVO723777MRE23@EME',
    updated: '2026-09-30T14:07:55.315Z',
    digest: '29bd235e27e32783d619859ceb88160aeef9b0b6f021233da79eb5283fbad720',
  },
]

/** Apply the 1 cent/kWh retailer rate to direct solar for the two
 * verified general-supply EV revisions only. Keep the original detail
 * in the capture. Never extend government or stored export benefits. */
export function applyOvoCredit(row: Recurring) {
  if (row.endpoint !== 'ovo-energy' || row.distributor !== 'SA Power Networks') return
  const pin = reviewed.find(({ id }) => id === row.planId)
  if (!pin || row.lastUpdated !== pin.updated || row.sha256 !== pin.digest) return
  if (
    row.offerType !== 'MARKET' ||
    row.controlledLoad ||
    row.effectiveFrom !== '2026-10-01T00:00:00.000Z' ||
    row.effectiveTo !== null ||
    Date.parse(row.reviewedAt) < Date.parse('2027-01-01T12:11:15Z')
  )
    return

  const dates = row.creditDates
  const sell = row.schedule?.sell
  if (
    !dates ||
    dates === 'revision' ||
    dates.from !== '2023-07-01' ||
    dates.through !== '2024-06-30' ||
    sell?.default !== '0.01' ||
    sell.periods.length ||
    row.schedule?.stored ||
    row.sale
  )
    return

  row.creditDates = 'revision'
  row.checks.push('OVO confirmed 1¢/kWh for direct solar on 1 Jan 2027 despite older feed dates')
}
