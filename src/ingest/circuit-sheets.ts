import { circuitEstimate, listedCircuitEstimate, type Recurring } from '../national/terms.ts'
import { canonical, hash } from './store.ts'
import { reviewedSheets } from './circuit-revisions.ts'

/** Estimate one daily charge for an existing Victorian circuit when
 * the exact residential fact sheet lists a single supply price and
 * controlled usage in c/kWh. Zero here is the estimated increment,
 * not a contractual waiver. Keep all installation and access checks.
 * Reviewed 2 January 2027. Recheck at the July tariff reset or on
 * any change of scope or source bytes. See audit/market/sheets.md.
 * The owner also accepts a single listed fee for one priced circuit
 * without a verified sheet. Require one original block, since a timed
 * reader can collapse several bands with conflicting daily fees. */
export function estimateCircuitFee(row: Recurring, singleCircuit = false) {
  const terms = row.automatic
  const circuit = terms?.circuits[0]
  if (
    !row.controlledLoad ||
    !terms ||
    terms.circuits.length !== 1 ||
    circuit?.supplyAUD !== null ||
    terms.changes ||
    terms.metering !== null ||
    row.purchaseGST !== 'add-10-percent' ||
    row.supplyAUD === null
  )
    return
  const at = Date.parse(row.reviewedAt)
  if (!(at >= Date.parse('2027-01-02T00:00:00Z'))) return
  const scope = [
    row.endpoint,
    row.planId,
    row.lastUpdated,
    row.sha256,
    row.distributor,
    row.offerType,
    row.effectiveFrom,
    row.effectiveTo,
    row.supplyAUD,
    circuit,
  ]
  const verified =
    at < Date.parse('2027-06-30T14:00:00Z') && reviewedSheets.has(hash(canonical(scope)))
  if (
    !verified &&
    (!singleCircuit ||
      circuit.index !== 0 ||
      terms.holds.includes('circuit structure unresolved') ||
      terms.holds.includes('check additional demand supply'))
  )
    return
  circuit.supplyAUD = '0'
  row.checks.push(verified ? circuitEstimate : listedCircuitEstimate)
}
