import type { Recurring } from '../national/terms.ts'
import { canonical, hash } from './store.ts'
import { bundledSupply } from './vdo-revisions.ts'

/** Apply the reviewed Victorian domestic standing tariff to January
 * revisions only. The single daily charge covers both meters. Keep the
 * feed's ex-GST usage prices and every eligibility and installation check.
 * The 2026–27 schedule ends at midnight Melbourne time on 1 July.
 * See audit/market/circuits.md for the scope and review procedure. */
export function applyBundledSupply(row: Recurring) {
  const terms = row.automatic
  const circuit = terms?.circuits[0]
  if (
    row.offerType !== 'STANDING' ||
    !row.controlledLoad ||
    !terms ||
    terms.changes ||
    terms.peak ||
    circuit?.supplyAUD !== null ||
    row.purchaseGST !== 'add-10-percent'
  )
    return

  const at = Date.parse(row.reviewedAt)
  if (!(at >= Date.parse('2027-01-02T00:00:00Z') && at < Date.parse('2027-06-30T14:00:00Z'))) return
  const scope = [
    row.endpoint,
    row.planId,
    row.lastUpdated,
    row.sha256,
    row.distributor,
    row.effectiveFrom,
    row.effectiveTo,
    row.supplyAUD,
    row.clock,
    row.pricingModel,
    terms.circuits,
    row.schedule?.buy,
  ]
  if (!bundledSupply.has(hash(canonical(scope)))) return

  circuit.supplyAUD = '0'
  row.checks.push(
    'Victorian Default Offer includes the circuit in the daily supply charge through 30 June 2027',
  )
}
