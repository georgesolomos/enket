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
  const status: Status = reasons.some((r) => r.status === 'ineligible')
    ? 'ineligible'
    : reasons.some((r) => r.status === check)
      ? check
      : 'eligible'
  return { status, reasons }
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
      status: !start ? check : now >= Date.parse(start) ? 'eligible' : 'ineligible',
      code: 'availability',
      path: '/effectiveFrom',
      reason: start ? 'Available from ' + start : 'Confirm missing or invalid start instant',
    },
  ]
  if (end)
    reasons.push({
      status: end === 'invalid' ? check : now < Date.parse(end) ? 'eligible' : 'ineligible',
      code: 'availability',
      path: '/effectiveTo',
      reason: end === 'invalid' ? 'Confirm invalid end instant' : 'Available until ' + end,
    })
  return reasons
}

function planChecks(offer: NormalisedOffer, home: Profile, now: number) {
  const { constraints: c, detail: d, interpretation } = offer
  const { site } = home
  const reasons: Reason[] = []
  const add = (status: Status, path: string, code: Check, reason: string, statement?: string) =>
    reasons.push({ status, path, code, reason, ...(statement ? { statement } : {}) })
  const test = (pass: boolean, path: string, code: Check, reason: string) =>
    add(pass ? 'eligible' : 'ineligible', path, code, reason)
  test(
    d.customerType === 'RESIDENTIAL',
    '/customerType',
    'customer-type',
    'Residential customers only',
  )
  test(d.fuelType === 'ELECTRICITY', '/fuelType', 'fuel', 'Electricity offers only')

  reasons.push(...availability(c, now))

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
  match('/geography/includedPostcodes', 'postcode', c.includedPostcodes, site.postcode)
  if (!c.excludedPostcodes)
    add(check, '/geography/excludedPostcodes', 'postcode', 'Confirm malformed postcode exclusions')
  else if (c.excludedPostcodes.includes(site.postcode))
    add(
      'ineligible',
      '/geography/excludedPostcodes',
      'postcode',
      'Postcode ' + site.postcode + ' is explicitly excluded',
    )
  match('/geography/distributors', 'distributor', c.distributors, site.distributor)

  const terms = c.terms ?? ''
  const termsPath = root + '/terms'
  if (d.electricityContract['terms'] !== undefined && !c.terms)
    add(check, termsPath, 'contract', 'Confirm unreadable contract terms')
  const conditions = (c.eligibility ?? []).map((item, i) => ({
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

  if (!c.eligibility)
    add(
      check,
      root + '/eligibility',
      'retailer-condition',
      'Confirm malformed eligibility conditions',
    )
  const installation = clauses.find((x) => meterInstallation.test(x.description))
  for (const { item, path, description } of conditions) {
    if (/estimate based on/i.test(description)) {
      add(
        check,
        path,
        'equipment',
        'Check actual equipment requirements separately from estimate assumptions',
      )
      continue
    }
    const type = item['type']
    if (
      type === 'EXISTING_SOLAR' ||
      type === 'EXISTING_BATTERY' ||
      type === 'EXISTING_SMART_METER'
    ) {
      const [label, present, code] =
        type === 'EXISTING_SOLAR'
          ? (['solar', site.solarPeakW > 0, 'solar'] as const)
          : type === 'EXISTING_BATTERY'
            ? (['battery', home.battery !== null, 'battery'] as const)
            : (['smart meter', site.smartMeter, 'smart-meter'] as const)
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
    } else
      add(
        check,
        path,
        'retailer-condition',
        typeof item['information'] === 'string'
          ? 'Confirm ' + item['information']
          : 'Confirm retailer condition ' + (typeof type === 'string' ? type : 'of unknown type'),
        description,
      )

    // P0 Solar Savers restricts inverter capacity, which is independent of PV peak output.
    if (
      d.brand === 'agl' &&
      d.planId === 'AGL1067273MRE3@EME' &&
      d.lastUpdated === '2026-12-09T04:45:50.864Z' &&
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
  if (installation)
    add(
      check,
      installation.path,
      'installation',
      'Check eligibility for the offered meter installation',
    )
  else match(root + '/meterTypes', 'meter type', c.meterTypes, site.meterType)
  return decision(reasons)
}

// Only the plan checks determine eligibility. No combination of benefits is authorised here.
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
      reason: excluded
        ? 'Household does not receive a government FiT'
        : item.kind === 'solarFeedInTariff'
          ? 'Verify scheme entitlement, energy origin and combination rules'
          : 'Verify benefit conditions, enrolment and interaction with other credits',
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
