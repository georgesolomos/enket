/** Only the public Energy Made Easy ID and the submitted four-digit
 * postcode belong in this external link. Preserve leading zeroes. */
export function energyMadeEasy(planId: string, postcode: string) {
  const id = /^([A-Z0-9]+)@EME$/.exec(planId)?.[1]
  if (!id || !/^\d{4}$/.test(postcode)) return
  return 'https://www.energymadeeasy.gov.au/plan?id=' + id + '&postcode=' + postcode
}

/** Owner quotes use internal keys to distinguish revisions, without a public ID. */
export function publicPlanId(planId: string) {
  return planId.startsWith('owner-') ? undefined : planId
}

export function planIdLabel(planId: string) {
  return publicPlanId(planId) ?? 'Unavailable'
}

/** Only this reviewed offer has a retailer link. Never append household fields. */
export function retailerPage(planId: string) {
  if (planId !== 'owner-agl-battery-rewards') return
  return 'https://www.agl.com.au/residential/energy/compare-plans/battery-rewards-plan'
}
