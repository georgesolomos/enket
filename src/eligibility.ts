import { z } from 'zod'
import type { NormalisedOffer } from './offer.ts'
import { profile, type Profile } from './profile.ts'
import { assessEffort } from './interpret/preferences.ts'

type Status = 'eligible' | 'ineligible' | 'needs-confirmation'
// Codes survive projection. Private explanations may contain source prose or household fields.
export const checkCode = z.enum([
  'availability',
  'customer-type',
  'fuel',
  'postcode',
  'distributor',
  'meter',
  'contract',
  'network-tariff',
  'smart-meter',
  'solar',
  'battery',
  'vpp',
  'equipment',
  'qualifications',
  'retailer-condition',
  'inverter',
  'government-fit',
  'installation',
  'benefit',
])
type Check = z.infer<typeof checkCode>
type Reason = { status: Status; path: string; code: Check; reason: string; statement?: string }

const root = '/electricityContract'
const confirm = 'needs-confirmation'
const instant = z.iso.datetime({ offset: true })

// These phrases prompt follow-up, never automatic exclusion. Keep the
// installation verb within 25 characters of the meter in either order.
const signUpRestriction =
  /restricted plan|only available|must (?:be|have|meet)|eligibility criteria|qualifying system/i
const pendingInstallation = /in the process of|or installing/i
const estimateAssumption = /estimate based on/i
const networkCondition = /network tariff|tariff assignment/i
const meterInstallation = /install.{0,25}smart meter|smart meter.{0,25}install/i

function decision(reasons: Reason[]) {
  let status: Status = 'eligible'
  if (reasons.some((reason) => reason.status === 'ineligible')) status = 'ineligible'
  else if (reasons.some((reason) => reason.status === confirm)) status = confirm
  return { status, reasons }
}

function eligibilityStatus(pass: boolean) {
  return pass ? 'eligible' : 'ineligible'
}

function availability(constraints: NormalisedOffer['constraints'], now: number): Reason[] {
  const { effectiveFrom: start, effectiveTo: end } = constraints

  // Start is inclusive and end exclusive. An inverted interval cannot
  // establish either boundary, even if both timestamps parse.
  if (start && end && Date.parse(end) <= Date.parse(start))
    return [
      {
        status: confirm,
        code: 'availability',
        path: '/effectiveTo',
        reason: 'End must be later than start',
      },
    ]

  const startReason = start ? 'Available from ' + start : 'Confirm missing or invalid start instant'
  const reasons: Reason[] = [
    {
      status: start ? eligibilityStatus(now >= Date.parse(start)) : confirm,
      code: 'availability',
      path: '/effectiveFrom',
      reason: startReason,
    },
  ]
  if (!end) return reasons

  const invalid = end === 'invalid'
  reasons.push({
    status: invalid ? confirm : eligibilityStatus(now < Date.parse(end)),
    code: 'availability',
    path: '/effectiveTo',
    reason: invalid ? 'Confirm invalid end instant' : 'Available until ' + end,
  })
  return reasons
}

function planReasons() {
  const reasons: Reason[] = []
  const add = (status: Status, path: string, code: Check, reason: string, statement?: string) =>
    reasons.push({ status, path, code, reason, ...(statement ? { statement } : {}) })
  const test = (pass: boolean, path: string, code: Check, reason: string) =>
    add(eligibilityStatus(pass), path, code, reason)
  const match = (
    path: string,
    label: 'postcode' | 'distributor' | 'meter type',
    values: string[] | null,
    value: string | null | undefined,
  ) => {
    const code = label === 'meter type' ? 'meter' : label
    if (!values) {
      const message = 'Confirm accepted ' + label + ' values with the retailer'
      add(confirm, path, code, message)
      return
    }
    if (!value) {
      add(confirm, path, code, 'Confirm household ' + label)
      return
    }

    const expected = value.toLowerCase()
    const found = values.some((listed) => listed.toLowerCase() === expected)
    const result = found ? ' is listed' : ' is not listed'
    test(found, path, code, label + ' ' + value + result)
  }
  return { reasons, add, test, match }
}

type Checks = ReturnType<typeof planReasons>

function contractChecks(offer: NormalisedOffer, site: Profile['site'], { add }: Checks) {
  const { constraints, detail, interpretation } = offer
  const terms = constraints.terms ?? ''
  const termsPath = root + '/terms'
  if (detail.electricityContract['terms'] !== undefined && !constraints.terms)
    add(confirm, termsPath, 'contract', 'Confirm unreadable contract terms')

  const conditions = (constraints.eligibility ?? []).map((item, i) => ({
    path: root + '/eligibility/' + i,
    item,
    description: typeof item['description'] === 'string' ? item['description'] : '',
  }))
  const clauses = [{ path: termsPath, description: terms }, ...conditions]

  const network = clauses.find((x) => networkCondition.test(x.description))
  if (network)
    add(
      confirm,
      network.path,
      'network-tariff',
      site.networkTariff
        ? 'Confirm the retailer accepts network tariff ' + site.networkTariff
        : 'Find the household network tariff and confirm it is accepted',
    )

  if (signUpRestriction.test(terms))
    add(confirm, termsPath, 'contract', 'Confirm additional sign-up restrictions in the contract')
  if (/smart meter/i.test(terms) && site.smartMeter !== true)
    add(
      confirm,
      termsPath,
      'smart-meter',
      'Confirm smart meter requirements or installation options',
    )

  // Only a VPP lead can produce an assumed requirement (interpret/rules.ts).
  if (interpretation.vpp.participation === 'assumed-required')
    add(
      confirm,
      interpretation.leads.find((l) => l.kind === 'vpp')!.path,
      'vpp',
      'Assume VPP participation and check equipment compatibility and dispatch terms',
    )

  if (!constraints.eligibility)
    add(
      confirm,
      root + '/eligibility',
      'retailer-condition',
      'Confirm malformed eligibility conditions',
    )
  return { conditions, clauses }
}

type Condition = ReturnType<typeof contractChecks>['conditions'][number]

// The API eligibility clause in audit/sample.md applies only to this
// Solar Savers revision. Both fragments must still occur together.
// The inclusive 10 kW ceiling covers all inverters, not panel output.
const solarSavers = {
  brand: 'agl',
  planId: 'AGL1067273MRE3@EME',
  lastUpdated: '2026-12-09T04:45:50.864Z',
  inverterClause: 'total inverter capacity of no greater than 10kW',
  feedInClause: 'not receiving a FiT from a government scheme',
  maxTotalInverterW: 10_000,
}

function solarSaversChecks(
  detail: NormalisedOffer['detail'],
  site: Profile['site'],
  { description, path }: Condition,
  { add, test }: Checks,
) {
  if (detail.brand !== solarSavers.brand) return
  if (detail.planId !== solarSavers.planId) return
  if (detail.lastUpdated !== solarSavers.lastUpdated) return
  if (!description.includes(solarSavers.inverterClause)) return
  if (!description.includes(solarSavers.feedInClause)) return

  const pointer = path + '/description'
  if (site.totalInverterW == null)
    add(confirm, pointer, 'inverter', 'Confirm total inverter capacity')
  else
    test(
      site.totalInverterW <= solarSavers.maxTotalInverterW,
      pointer,
      'inverter',
      'Total inverter capacity must not exceed 10 kW',
    )

  if (site.governmentFit == null)
    add(confirm, pointer, 'government-fit', 'Confirm government FiT status')
  else
    test(
      !site.governmentFit,
      pointer,
      'government-fit',
      'Existing government FiT recipients are excluded',
    )
}

function requiredEquipment(type: unknown, { site, battery }: Profile) {
  switch (type) {
    case 'EXISTING_SOLAR':
      return { label: 'solar', present: site.solarPeakW > 0, code: 'solar' } as const
    case 'EXISTING_BATTERY':
      return { label: 'battery', present: battery !== null, code: 'battery' } as const
    case 'EXISTING_SMART_METER':
      return { label: 'smart meter', present: site.smartMeter, code: 'smart-meter' } as const
    default:
      return null
  }
}

function checkCondition(
  condition: Condition,
  home: Profile,
  meterOffer: boolean,
  detail: NormalisedOffer['detail'],
  checks: Checks,
) {
  const { item, path, description } = condition
  const { site } = home
  const { add, test } = checks

  if (estimateAssumption.test(description)) {
    add(
      confirm,
      path,
      'equipment',
      'Check actual equipment requirements separately from estimate assumptions',
    )
    return
  }

  const type = item['type']
  const equipment = requiredEquipment(type, home)
  if (equipment) {
    const { label, present, code } = equipment
    // A separate meter installation offer cannot satisfy solar or battery conditions.
    const offersMeter = code === 'smart-meter' && meterOffer
    const mayInstall = offersMeter || pendingInstallation.test(description)
    if (!present && mayInstall)
      add(
        confirm,
        path,
        code,
        'Check whether a pending installation meets the ' + label + ' condition',
      )
    else if (present == null) add(confirm, path, code, 'Confirm existing ' + label)
    else test(present, path, code, 'Requires existing ' + label)

    if (item['description'] !== undefined || item['information'] !== undefined)
      add(
        confirm,
        path,
        'qualifications',
        'Check additional ' + label + ' qualifications with the retailer',
        description,
      )
  } else {
    const conditionType = typeof type === 'string' ? type : 'of unknown type'
    add(
      confirm,
      path,
      'retailer-condition',
      typeof item['information'] === 'string'
        ? 'Confirm ' + item['information']
        : 'Confirm retailer condition ' + conditionType,
      description,
    )
  }

  solarSaversChecks(detail, site, condition, checks)
}

function planChecks(offer: NormalisedOffer, home: Profile, now: number) {
  const { constraints, detail } = offer
  const { site } = home
  const checks = planReasons()
  const { reasons, add, test, match } = checks

  test(
    detail.customerType === 'RESIDENTIAL',
    '/customerType',
    'customer-type',
    'Residential customers only',
  )
  test(detail.fuelType === 'ELECTRICITY', '/fuelType', 'fuel', 'Electricity offers only')

  reasons.push(...availability(constraints, now))

  match('/geography/includedPostcodes', 'postcode', constraints.includedPostcodes, site.postcode)
  if (!constraints.excludedPostcodes)
    add(
      confirm,
      '/geography/excludedPostcodes',
      'postcode',
      'Confirm malformed postcode exclusions',
    )
  else if (constraints.excludedPostcodes.includes(site.postcode))
    add(
      'ineligible',
      '/geography/excludedPostcodes',
      'postcode',
      'Postcode ' + site.postcode + ' is explicitly excluded',
    )
  match('/geography/distributors', 'distributor', constraints.distributors, site.distributor)

  const { clauses, conditions } = contractChecks(offer, site, checks)
  const installation = clauses.find((x) => meterInstallation.test(x.description))
  for (const condition of conditions)
    checkCondition(condition, home, installation !== undefined, detail, checks)

  if (installation)
    add(
      confirm,
      installation.path,
      'installation',
      'Check eligibility for the offered meter installation',
    )
  else match(root + '/meterTypes', 'meter type', constraints.meterTypes, site.meterType)
  return decision(reasons)
}

function benefitReason(excluded: boolean, kind: string) {
  if (excluded) return 'Household does not receive a government FiT'
  if (kind === 'solarFeedInTariff')
    return 'Verify scheme entitlement, energy origin and combination rules'
  return 'Verify benefit conditions, enrolment and interaction with other credits'
}

/**
 * Check the plan separately from optional benefits. Unknown conditions
 * require confirmation even when the equipment appears to match.
 */
export function assessEligibility(offer: NormalisedOffer, input: unknown, at: string) {
  const home = profile.parse(input)
  const now = Date.parse(instant.parse(at))
  const plan = planChecks(offer, home, now)

  const benefits = offer.benefits.map((item) => {
    const excluded =
      item.kind === 'solarFeedInTariff' &&
      item.payerType === 'GOVERNMENT' &&
      home.site.governmentFit === false
    const reason: Reason = {
      path: item.path,
      code: excluded ? 'government-fit' : 'benefit',
      status: excluded ? 'ineligible' : confirm,
      reason: benefitReason(excluded, item.kind),
    }
    return { ...item, ...decision([reason]) }
  })
  return {
    planId: offer.detail.planId,
    lastUpdated: offer.detail.lastUpdated,
    at,
    plan,
    benefits,
    preferences: assessEffort(offer.interpretation, home),
  }
}
