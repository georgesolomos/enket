/** Only the public Energy Made Easy ID and the submitted four-digit
 * postcode belong in this external link. Preserve leading zeroes. */
export function energyMadeEasy(planId: string, postcode: string) {
  const id = /^([A-Z0-9]+)@EME$/.exec(planId)?.[1]
  if (!id || !/^\d{4}$/.test(postcode)) return
  return 'https://www.energymadeeasy.gov.au/plan?id=' + id + '&postcode=' + postcode
}
