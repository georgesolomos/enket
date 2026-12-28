import { z } from 'zod'
import { assessEligibility } from '../eligibility.ts'
import type { NormalisedOffer } from '../offer.ts'
import { operation } from '../preferences.ts'
import { profile } from '../profile.ts'

// Mandatory conditions of the base offer. Optional battery actions are checked separately.
export const requirements = z.strictObject({
  retailerControl: z.enum(['required', 'optional', 'none']).nullable(),
  requiredOperation: operation.or(z.literal('none')).nullable(),
})
type Requirements = z.infer<typeof requirements>

/**
 * Apply mandatory conditions and owner vetoes to the shortlist. Check optional actions
 * separately because a plan can be suitable even when the owner cannot dispatch.
 */
export function screenOffer(
  offer: NormalisedOffer,
  input: unknown,
  at: string,
  conditions: Requirements,
) {
  const home = profile.parse(input)
  const prefs = home.operatingPreferences
  const terms = requirements.parse(conditions)
  const eligibility = assessEligibility(offer, home, at)
  const vetoes: string[] = []
  const questions: string[] = []

  function requireConsent(consent: string | undefined, action: string) {
    if (consent === 'decline') vetoes.push('Owner declines ' + action)
    else if (consent !== 'allow') questions.push('Confirm willingness to accept ' + action)
  }
  if (terms.retailerControl === null) questions.push('Confirm whether retailer control is required')
  if (terms.retailerControl === 'required')
    requireConsent(prefs?.retailerControl, 'retailer control')
  if (offer.interpretation.vpp.participation === 'assumed-required')
    requireConsent(prefs?.vppParticipation, 'VPP participation')
  if (eligibility.preferences.some((p) => p.kind === 'market' && p.appliesTo === 'imports'))
    requireConsent(prefs?.marketExposure, 'market exposure')
  const mode = terms.requiredOperation
  if (mode === null) questions.push('Confirm the required operating mode')
  else if (mode !== 'none') {
    if (!prefs) questions.push('Confirm willingness to use ' + mode)
    else if (!prefs.willingness.includes(mode)) vetoes.push('Owner excludes ' + mode)
  }

  let status: 'shortlisted' | 'excluded' | 'needs-confirmation' = 'shortlisted'
  if (eligibility.plan.status === 'ineligible' || vetoes.length) status = 'excluded'
  else if (eligibility.plan.status === 'needs-confirmation' || questions.length)
    status = 'needs-confirmation'
  const dispatchHold =
    terms.retailerControl === 'required'
      ? 'Retailer dispatch instructions are not modelled. Confirm when the owner can operate the battery.'
      : null
  return { status, eligibility, vetoes, questions, dispatchHold }
}
