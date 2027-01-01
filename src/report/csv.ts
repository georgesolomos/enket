import { importReport, limits, type Report } from './files.ts'

// Quoting alone can leave text executable as a spreadsheet formula. Prefix risky text while
// keeping validated negative amounts numeric. Strip line breaks so each run occupies one
// physical line.
const formulaPrefix = /^[\s\p{Cf}]*[=+@-]/u

function text(value: string) {
  const cleaned = value.replace(/[\p{Cc}\u2028\u2029]/gu, ' ')
  const prefix = formulaPrefix.test(cleaned.normalize('NFKC')) ? "'" : ''
  return '"' + prefix + cleaned.replaceAll('"', '""') + '"'
}

type Offer = Report['comparison']['offers'][number]
type Result = Offer['policies'][number]['runs'][number]['result']

function runReasons(result: Result, screen: Offer['screen']) {
  if ('issues' in result) return result.issues
  if ('reason' in result) return [result.reason]
  if (result.status === 'modelled') return []
  return [
    ...('code' in result && result.code ? [result.code] : []),
    ...screen.vetoes,
    ...screen.questions,
    ...screen.plan.reasons
      .filter((reason) => reason.status !== 'eligible')
      .map((reason) => reason.code),
  ]
}

function runAmounts(result: Result) {
  const bill = 'bill' in result ? result.bill : null
  const flows = 'importedWh' in result ? result : null
  return {
    importedWh: flows?.importedWh,
    exportedWh: flows?.exportedWh,
    freeHouseholdWh: flows?.freeHouseholdWh,
    freeGridChargeWh: flows?.freeGridChargeWh,
    selectedSolarWh: flows?.selectedExport?.solarWh,
    selectedBatteryWh: flows?.selectedExport?.batteryWh,
    selectedCreditAUD: flows?.selectedExport?.creditAUD,
    finalBatteryWh: flows?.finalBatteryWh,
    billAUD: bill?.totalAUD,
    terminalAdjustmentAUD: result.status === 'modelled' ? result.terminalAdjustmentAUD : null,
    comparisonAUD: result.status === 'modelled' ? result.comparisonAUD : null,
  }
}

/**
 * Produce one spreadsheet-safe line per run in a validated private report.
 * Missing amounts remain blank. Wh and decimal AUD stay numeric including
 * negative costs. Reject output exceeding the encoded byte limit.
 */
export function summaryCSV(json: string) {
  const { input, comparison } = importReport(json)
  const encoder = new TextEncoder()
  let bytes = 0
  const lines: string[] = []
  function append(line: string) {
    // Include the two CRLF bytes appended to every line.
    bytes += encoder.encode(line).length + 2
    if (bytes > limits.csvBytes) throw Error('CSV exceeds byte limit')
    lines.push(line)
  }
  for (const [offerIndex, offer] of comparison.offers.entries()) {
    for (const [policyIndex, group] of offer.policies.entries()) {
      const { policy, summary } = group
      const charge = policy.kind === 'self-consumption' ? null : policy.charge
      for (const [i, { scenarioId, result, differenceAUD }] of group.runs.entries()) {
        const { scenario } = input.cases[i]!
        const reasons = runReasons(result, offer.screen)
        const ref = input.reference
        const row = {
          offerIndex,
          brand: text(offer.evidence.brand),
          planId: text(offer.evidence.planId),
          lastUpdated: text(offer.evidence.lastUpdated),
          policyIndex,
          policy: text(policy.kind),
          targetWh: charge?.targetWh,
          maxAUDPerKWh: charge?.maxAUDPerKWh,
          keepWh: policy.kind === 'selective-export' ? policy.keepWh : null,
          scenarioId: text(scenarioId),
          scenario: text(scenario.label),
          start: text(scenario.start),
          end: text(comparison.cases[i]!.range.end),
          terminalValueAUDPerKWh: scenario.terminalValueAUDPerKWh,
          status: text(result.status),
          reasons: text(reasons.join(' | ')),
          ...runAmounts(result),
          referenceOfferIndex: ref?.offerIndex,
          referencePolicyIndex: ref?.policyIndex,
          differenceAUD,
          modelledCases: summary.coverage.modelled,
          totalCases: summary.coverage.total,
          bestAUD: summary.range?.best.comparisonAUD,
          worstAUD: summary.range?.worst.comparisonAUD,
          minimumEveningWh: summary.minimumEveningWh,
        }
        if (!lines.length) append(Object.keys(row).join(','))
        append(Object.values(row).join(','))
      }
    }
  }
  return lines.join('\r\n') + '\r\n'
}
