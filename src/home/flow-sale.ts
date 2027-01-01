import { localWindow } from './calendar.ts'
import type { FlowSaleVersion } from './terms.ts'
import type { Settings } from './day.ts'
import { salePowerKW, storedSaleHold, surplusKWh } from './surplus.ts'

/**
 * Keep the historical pilot exclusion separate from the current household’s equipment
 * checks. A usable export example can still lack a purchase price.
 */
export function flowSaleAccess(v: FlowSaleVersion, settings: Settings) {
  const checks = [
    'smart-meter',
    'network-tariff',
    'fees',
    'direct-debit',
    'export-origin',
    'direct-solar-rights',
    'stored-solar-rights',
    'daily-tiers',
    'market-adjustment',
  ]
  const exclusions: string[] = []
  if (v.requires.includes('ev')) {
    checks.push('requires-ev')
    if (!settings.solarKW) exclusions.push('requires-solar')
    if (!settings.usableKWh) exclusions.push('requires-battery')
  } else checks.push('meter-conflict')
  if (v.requires.includes('existing-customer')) checks.push('closed-to-new-customers')
  if (v.joinBy)
    checks.push('prior-trial-enrolment', 'two-way-tariff', 'owner-schedules-stored-solar')
  if (v.freeWindow)
    checks.push('confirm-enrolment', 'unverified-free-tier', 'hourly-cap-wording', 'grid-charging')
  return {
    checks,
    exclusions,
    eligibility: exclusions.length ? 'excluded' : 'needs-confirmation',
    // The study assumed a Type 4 meter and declined market exposure. Applying those
    // assumptions to this home could wrongly exclude the plan.
    pilotScreen: {
      status: 'excluded',
      reason: v.meterTypes[0] === 'Type 0' ? 'meter' : 'market-exposure-veto',
    },
    comparisonOnly: true,
    purchasesHold: v.importBasis === 'adjusted' ? 'adjusted-imports' : 'unresolved-imports',
  }
}

/**
 * Compare immediate and evening sales for several remaining premium balances in Wh. A veto
 * removes stored sales while leaving a possible direct credit visible.
 */
export function flowSaleExample(
  v: FlowSaleVersion,
  settings: Settings,
  date: string,
  excluded: boolean,
) {
  const timing = localWindow(v, date, v.retailer)
  if (!timing) return { date, status: 'held' as const, reason: 'revision' }
  const window = { date, ...timing, directAt: '16:00', storedAt: '20:30' }
  if (excluded) return { ...window, status: 'inapplicable' as const, reason: 'equipment' }
  if (settings.solarKW < salePowerKW || settings.inverterOperatingKW < salePowerKW)
    return {
      ...window,
      status: 'inapplicable' as const,
      reason: settings.solarKW ? 'power-limit' : 'no-solar',
    }
  const { outsideAUDPerKWh, firstAUDPerKWh, tailAUDPerKWh } = v.retailer
  const storedHold = storedSaleHold(settings)
  // Test the whole 15 kWh premium, a partial last sale, and an
  // exhausted tier. None of these cases assumes a fresh daily reset.
  const balancesWh = [15_000, 500, 0]
  const cases = (storedHold ? [null] : balancesWh).map((remainingWh) => {
    const sale = surplusKWh(
      outsideAUDPerKWh,
      remainingWh === null ? null : { remainingWh, firstAUDPerKWh, tailAUDPerKWh },
    )
    return {
      remainingWh,
      directKWh: sale.directKWh,
      storedExportKWh: storedHold ? null : sale.storedExportKWh,
      directCreditAUD: sale.directCreditAUD,
      storedCreditAUD: sale.storedCreditAUD,
      shiftGainAUD: sale.shiftGainAUD,
      directHold: sale.directCreditAUD === null ? 'rate' : null,
      storedHold: storedHold ?? (sale.storedCreditAUD === null ? 'rate' : null),
    }
  })
  return {
    ...window,
    ...(cases.some((c) => c.directCreditAUD !== null || c.storedCreditAUD !== null)
      ? { status: 'indicative' as const }
      : { status: 'held' as const, reason: 'rate' }),
    assumption: 'spare-solar-after-use-and-reserve',
    balance: 'daily-15kWh',
    cases,
  }
}
