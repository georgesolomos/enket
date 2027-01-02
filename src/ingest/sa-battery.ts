import type { Recurring } from '../national/terms.ts'
import type { Period } from '../national/schedule.ts'

// Reviewed 2 January 2027. The source digest covers the entire contract
// and its postcode list. See audit/market/incentives.md for the consent,
// meter, threshold, and separate connection assumptions.
const reviews = [
  {
    id: 'GLO1231516MRE1@EME',
    updated: '2026-12-31T14:05:19.495Z',
    digest: 'feec6b9c9e32b3bcf9935e78b76f7d9827e533be01c33aeddb182f1794fcfbb2',
    circuit: false,
  },
  {
    id: 'GLO1231517MRE1@EME',
    updated: '2026-12-31T14:05:19.577Z',
    digest: 'b750d9dcd4436a4bea3db0e001898cbe6d8acb0fadb16810075767f760883ed5',
    circuit: true,
  },
]
function reviewed(row: Recurring) {
  return (
    row.endpoint === 'globird' &&
    row.distributor === 'SA Power Networks' &&
    row.offerType === 'MARKET' &&
    row.effectiveFrom === '2027-01-01T00:00:00.000Z' &&
    row.effectiveTo === null &&
    Date.parse(row.reviewedAt) >= Date.parse('2027-01-02T00:00:00Z') &&
    reviews.some(
      (r) =>
        r.id === row.planId &&
        r.updated === row.lastUpdated &&
        r.digest === row.sha256 &&
        r.circuit === row.controlledLoad,
    )
  )
}

const controlHold = 'confirm control and reward terms'
function expected(row: Recurring) {
  const schedule = row.schedule
  const base = schedule?.sell.periods[0]
  return (
    schedule?.clock === 'LOCAL' &&
    row.creditDates === 'revision' &&
    !schedule.stored &&
    schedule.sell.periods.length === 1 &&
    schedule.sell.default === '0.00' &&
    base?.days === 'daily' &&
    !base.season &&
    base.from === '16:00' &&
    base.until === '23:00' &&
    base.price === '0.01' &&
    base.allowance === undefined &&
    row.vpp === 'assumed-required' &&
    row.retailerControl === 'assumed-required' &&
    row.signUp?.length === 1 &&
    row.signUp[0] === 'other sign-up conditions' &&
    row.requires.includes('solar') &&
    row.requires.includes('battery') &&
    row.automatic?.holds.includes(controlHold) &&
    !row.reward
  )
}

/** Estimate self-scheduled SA sales on the two pinned revisions only.
 * Direct and stored solar share the inclusive 10¢ rate. Preserve the
 * base rate for direct-only shoulders and every unrelated cost hold.
 * The sign-up checkbox does not connect a battery or authorise dispatch. */
export function applySaBatteryEstimate(row: Recurring) {
  if (!reviewed(row) || !expected(row)) return
  const schedule = row.schedule!
  const base = schedule.sell.periods[0]!
  const shared: Period = {
    days: 'daily',
    from: '18:00',
    until: '21:00',
    price: '0.10',
    allowance: { firstKWh: 15, excess: base.price },
  }
  schedule.sell = {
    default: schedule.sell.default,
    periods: [{ ...base, until: '18:00' }, shared, { ...base, from: '21:00' }],
  }
  schedule.stored = { default: null, periods: [shared] }
  schedule.sharedExportTier = 'direct-first'
  row.signUp = ['solar and battery', 'VPP consent']
  row.vpp = 'optional'
  row.retailerControl = 'optional'
  row.automatic!.holds = row.automatic!.holds.filter((h) => h !== controlHold)
  row.reward = { noEveningImportsAUD: '1', examplePercent: 100, hourly: 'under-0.03-local-18-21' }
  row.checks = row.checks.filter(
    (c) =>
      ![
        'other sign-up conditions',
        'incentives and extra conditional credits excluded',
        'direct exports only, no government scheme',
        'confirm daily allowance and battery access',
      ].includes(c) &&
      !c.startsWith('Excluded $1 daily reward.') &&
      !c.startsWith('Excluded 10¢/kWh total'),
  )
  row.checks.push(
    'Check system compatibility, internet access, and other VPP commitments',
    'Assumes self-scheduled exports and daily rewards without VPP connection. Confirm both credits with GloBird.',
    'Assumes the listed 30 kWh resets daily for household use and charging. Check the billing cycle.',
  )
}
