import type { SubscriptionVersion } from './catalogue.ts'
import type { request } from './day.ts'

// The retailer can charge, pause and export. Willingness to let it do so
// neither confirms access nor supplies the missing dispatch and balance.
export function subscriptionResult(
  facts: SubscriptionVersion,
  q: ReturnType<typeof request.parse>,
) {
  const reason = 'monthly-allowance-and-retailer-control' as const
  const held = () => ({ status: 'held' as const, reasons: [reason] })
  const exclusions: string[] = []
  if (!q.home.solar) exclusions.push('requires-solar')
  if (!q.home.battery) exclusions.push('requires-battery')
  const choices = ['vpp', 'retailerControl', 'gridCharging', 'storedSales'] as const
  const checks = [
    'smart-meter',
    'vpp-eligibility',
    'network-tariff',
    'inverter-range-conflict',
    'battery-compatibility',
    'connectivity',
    'export-capability',
    'backup-reserve',
    'subscription-level',
    'monthly-allowance',
    'opening-balance',
    'carry-forward',
    'anniversary-reset',
    'retailer-dispatch',
  ]
  if (facts.controlledLoad) checks.push('controlled-load')
  return {
    facts,
    status: 'unsupported' as const,
    reason,
    eligibility: exclusions.length ? 'excluded' : 'needs-confirmation',
    exclusions,
    checks,
    ownerConflicts: choices.filter((choice) => q[choice] === 'decline'),
    ownerQuestions: choices.filter((choice) => q[choice] === 'ask'),
    vppRegistration: 'unknown',
    retailerControlPermission: 'unknown',
    gridPermission: 'unknown',
    storedExportPermission: 'unknown',
    summer: { netAUD: held() },
    winter: { netAUD: held() },
    annualAUD: held(),
  }
}
