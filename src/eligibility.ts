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
const check = 'needs-confirmation'
const networkCondition = /network tariff|tariff assignment/i
const meterInstallation = /install.{0,25}smart meter|smart meter.{0,25}install/i
const instant = z.iso.datetime({ offset: true })

function decision(reasons: Reason[]) {
  let status: Status = 'eligible'
  if (reasons.some((reason) => reason.status === 'ineligible')) status = 'ineligible'
  else if (reasons.some((reason) => reason.status === check)) status = check
  return { status, reasons }
}

function eligibilityStatus(pass: boolean) {
  return pass ? 'eligible' : 'ineligible'
}

function availability(c: NormalisedOffer['constraints'], now: number): Reason[] {
  const { effectiveFrom: start, effectiveTo: end } = c
  if (start && end && Date.parse(end) <= Date.parse(start))
    return [
      {
        status: check,
        code: 'availability',
        path: '/effectiveTo',
        reason: 'End must be later than start',
      },
    ]
  const reasons: Reason[] = [
    {
      status: !start ? check : eligibilityStatus(now >= Date.parse(start)),
      code: 'availability',
      path: '/effectiveFrom',
      reason: start ? 'Available from ' + start : 'Confirm missing or invalid start instant',
    },
  ]
  if (end)
    reasons.push({
      status: end === 'invalid' ? check : eligibilityStatus(now < Date.parse(end)),
      code: 'availability',
      path: '/effectiveTo',
      reason: end === 'invalid' ? 'Confirm invalid end instant' : 'Available until ' + end,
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
    if (!values) add(check, path, code, 'Confirm accepted ' + label + ' values with the retailer')
    else if (!value) add(check, path, code, 'Confirm household ' + label)
    else {
      const found = values.some((x) => x.toLowerCase() === value.toLowerCase())
      test(found, path, code, label + ' ' + value + (found ? ' is listed' : ' is not listed'))
    }
  }
  return { reasons, add, test, match }
}

type Checks = ReturnType<typeof planReasons>

function contractChecks(offer: NormalisedOffer, site: Profile['site'], { add }: Checks) {
  const { constraints, detail, interpretation } = offer
  const terms = constraints.terms ?? ''
  const termsPath = root + '/terms'
  if (detail.electricityContract['terms'] !== undefined && !constraints.terms)
    add(check, termsPath, 'contract', 'Confirm unreadable contract terms')
  const conditions = (constraints.eligibility ?? []).map((item, i) => ({
    path: root + '/eligibility/' + i,
    item,
    description: typeof item['description'] === 'string' ? item['description'] : '',
  }))
  const clauses = [{ path: termsPath, description: terms }, ...conditions]
  const network = clauses.find((x) => networkCondition.test(x.description))
  if (network)
    add(
      check,
      network.path,
      'network-tariff',
      site.networkTariff
        ? 'Confirm the retailer accepts network tariff ' + site.networkTariff
        : 'Find the household network tariff and confirm it is accepted',
    )
  if (
    /restricted plan|only available|must (?:be|have|meet)|eligibility criteria|qualifying system/i.test(
      terms,
    )
  )
    add(check, termsPath, 'contract', 'Confirm additional sign-up restrictions in the contract')
  if (/smart meter/i.test(terms) && site.smartMeter !== true)
    add(check, termsPath, 'smart-meter', 'Confirm smart meter requirements or installation options')
  if (interpretation.vpp.participation === 'assumed-required')
    add(
      check,
      interpretation.leads.find((l) => l.kind === 'vpp')!.path,
      'vpp',
      'Assume VPP participation and check equipment compatibility and dispatch terms',
    )

  if (!constraints.eligibility)
    add(
      check,
      root + '/eligibility',
      'retailer-condition',
      'Confirm malformed eligibility conditions',
    )
  return { conditions, clauses }
}

type Condition = ReturnType<typeof contractChecks>['conditions'][number]

function solarSaversChecks(
  detail: NormalisedOffer['detail'],
  site: Profile['site'],
  { description, path }: Condition,
  { add, test }: Checks,
) {
  // This Solar Savers revision limits total inverter capacity. Panel output alone cannot
  // establish eligibility.
  if (
    detail.brand === 'agl' &&
    detail.planId === 'AGL1067273MRE3@EME' &&
    detail.lastUpdated === '2026-12-09T04:45:50.864Z' &&
    description.includes('total inverter capacity of no greater than 10kW') &&
    description.includes('not receiving a FiT from a government scheme')
  ) {
    const pointer = path + '/description'
    if (site.totalInverterW == null)
      add(check, pointer, 'inverter', 'Confirm total inverter capacity')
    else
      test(
        site.totalInverterW <= 10000,
        pointer,
        'inverter',
        'Total inverter capacity must not exceed 10 kW',
      )
    if (site.governmentFit == null)
      add(check, pointer, 'government-fit', 'Confirm government FiT status')
    else
      test(
        !site.governmentFit,
        pointer,
        'government-fit',
        'Existing government FiT recipients are excluded',
      )
  }
}

function checkCondition(
  condition: Condition,
  home: Profile,
  installation: boolean,
  detail: NormalisedOffer['detail'],
  checks: Checks,
) {
  const { item, path, description } = condition
  const { site } = home
  const { add, test } = checks

  if (/estimate based on/i.test(description)) {
    add(
      check,
      path,
      'equipment',
      'Check actual equipment requirements separately from estimate assumptions',
    )
    return
  }
  const type = item['type']
  const equipment = {
    EXISTING_SOLAR: ['solar', site.solarPeakW > 0, 'solar'],
    EXISTING_BATTERY: ['battery', home.battery !== null, 'battery'],
    EXISTING_SMART_METER: ['smart meter', site.smartMeter, 'smart-meter'],
  } as const
  if (type === 'EXISTING_SOLAR' || type === 'EXISTING_BATTERY' || type === 'EXISTING_SMART_METER') {
    const [label, present, code] = equipment[type]
    if (
      (!present && /in the process of|or installing/i.test(description)) ||
      (type === 'EXISTING_SMART_METER' && installation && !present)
    )
      add(
        check,
        path,
        code,
        'Check whether a pending installation meets the ' + label + ' condition',
      )
    else if (present == null) add(check, path, code, 'Confirm existing ' + label)
    else test(present, path, code, 'Requires existing ' + label)
    if (item['description'] !== undefined || item['information'] !== undefined)
      add(
        check,
        path,
        'qualifications',
        'Check additional ' + label + ' qualifications with the retailer',
        description,
      )
  } else {
    const conditionType = typeof type === 'string' ? type : 'of unknown type'
    add(
      check,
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
    add(check, '/geography/excludedPostcodes', 'postcode', 'Confirm malformed postcode exclusions')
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
    checkCondition(condition, home, !!installation, detail, checks)
  if (installation)
    add(
      check,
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
      status: excluded ? 'ineligible' : check,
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
