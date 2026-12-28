import type { Interpretation } from './rules.ts'
import type { Preferences } from '../preferences.ts'

function controlFit(plan: Interpretation, preferences: Preferences['operatingPreferences']) {
  const declined = preferences?.vppParticipation === 'decline'
  if (plan.vpp.participation === 'optional') return declined ? 'skip-vpp' : 'optional-vpp'
  if (declined) return 'conflict'
  return preferences?.retailerControl === 'decline'
    ? 'check-for-mandatory-control'
    : 'check-control'
}

/** Distinguish contract exposure from actions to access an optional benefit.
 * A preference can veto a step but cannot establish permission or eligibility.
 */
export function assessEffort(plan: Interpretation, profile: Preferences) {
  const preferences = profile.operatingPreferences
  const simple = profile.priorities.includes('simplerOperation')
  return plan.effort.map((factor) => {
    const { kind, appliesTo } = factor
    if (kind === 'market' && preferences?.marketExposure === 'decline')
      return { ...factor, fit: appliesTo === 'imports' ? 'conflict' : 'check-export-exposure' }
    if (kind === 'control') return { ...factor, fit: controlFit(plan, preferences) }
    if (kind === 'schedule') {
      const buying = appliesTo === 'imports'
      const consent = buying ? preferences?.gridCharging : preferences?.batteryExport
      if (consent === 'decline')
        return { ...factor, fit: buying ? 'skip-grid-charging' : 'skip-battery-export' }
      if (consent === 'allow' && preferences?.willingness.includes('scheduled'))
        return { ...factor, fit: 'schedule-acceptable' }
    }
    if (simple && ['market', 'events', 'threshold', 'demand'].includes(kind))
      return { ...factor, fit: 'extra-attention' }
    return { ...factor, fit: 'consider' }
  })
}
