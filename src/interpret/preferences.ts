import type { Interpretation } from './rules.ts'
import type { Preferences } from '../preferences.ts'
// Distinguish exposure through a contract from actions to access an optional benefit.
export function assessEffort(plan: Interpretation, profile: Preferences) {
  const prefs = profile.operatingPreferences
  const simple = profile.priorities.includes('simplerOperation')
  return plan.effort.map((factor) => {
    const { kind, appliesTo } = factor
    const consent =
      kind === 'market'
        ? prefs?.marketExposure
        : kind === 'control'
          ? prefs?.retailerControl
          : kind === 'schedule'
            ? appliesTo === 'imports'
              ? prefs?.gridCharging
              : prefs?.batteryExport
            : undefined
    if (kind === 'market' && consent === 'decline')
      return { ...factor, fit: appliesTo === 'imports' ? 'conflict' : 'check-export-exposure' }
    if (kind === 'control') {
      if (plan.vpp.participation === 'optional')
        return {
          ...factor,
          fit: prefs?.vppParticipation === 'decline' ? 'skip-vpp' : 'optional-vpp',
        }
      if (prefs?.vppParticipation === 'decline') return { ...factor, fit: 'conflict' }
      return {
        ...factor,
        fit: consent === 'decline' ? 'check-for-mandatory-control' : 'check-control',
      }
    }
    if (kind === 'schedule' && consent === 'decline')
      return {
        ...factor,
        fit: appliesTo === 'imports' ? 'skip-grid-charging' : 'skip-battery-export',
      }
    if (kind === 'schedule' && consent === 'allow' && prefs?.willingness.includes('scheduled'))
      return { ...factor, fit: 'schedule-acceptable' }
    if (simple && ['market', 'events', 'threshold', 'demand'].includes(kind))
      return { ...factor, fit: 'extra-attention' }
    return { ...factor, fit: 'consider' }
  })
}
