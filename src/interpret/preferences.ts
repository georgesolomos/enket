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

// Scheduling one direction does not grant consent for the other.
// Allowing an action and agreeing to schedule it are separate choices.
function scheduleFit(
  side: Interpretation['effort'][number]['appliesTo'],
  preferences: Preferences['operatingPreferences'],
) {
  const buying = side === 'imports'
  const consent = buying ? preferences?.gridCharging : preferences?.batteryExport
  if (consent === 'decline') {
    return buying ? 'skip-grid-charging' : 'skip-battery-export'
  }
  const scheduled = preferences?.willingness.includes('scheduled')
  return consent === 'allow' && scheduled ? 'schedule-acceptable' : 'consider'
}

/**
 * Distinguish mandatory exposure from optional actions. A preference can rule out an
 * action without establishing whether the household qualifies for the plan.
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
      const fit = scheduleFit(appliesTo, preferences)
      return { ...factor, fit }
    }
    if (simple && ['market', 'events', 'threshold', 'demand'].includes(kind))
      return { ...factor, fit: 'extra-attention' }
    return { ...factor, fit: 'consider' }
  })
}
