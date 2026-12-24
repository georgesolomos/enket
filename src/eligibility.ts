import { z } from 'zod'
import type { NormalisedOffer } from './offer.ts'
import { profile, type Profile } from './profile.ts'
import { assessEffort } from './interpret/preferences.ts'

type Status = 'eligible' | 'ineligible' | 'needs-confirmation'
type Reason = { status: Status; path: string; reason: string; statement?: string }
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
    return [{ status: check, path: '/effectiveTo', reason: 'End must be later than start' }]
  const reasons: Reason[] = [
    {
      status: !start ? check : now >= Date.parse(start) ? 'eligible' : 'ineligible',
      path: '/effectiveFrom',
      reason: start ? 'Available from ' + start : 'Confirm missing or invalid start instant',
    },
  ]
  if (end)
    reasons.push({
      status: end === 'invalid' ? check : now < Date.parse(end) ? 'eligible' : 'ineligible',
      path: '/effectiveTo',
      reason: end === 'invalid' ? 'Confirm invalid end instant' : 'Available until ' + end,
    })
  return reasons
}

function planChecks(offer: NormalisedOffer, home: Profile, now: number) {
  const { constraints: c, detail: d, interpretation } = offer
  const { site } = home
  const reasons: Reason[] = []
  const add = (status: Status, path: string, reason: string, statement?: string) =>
    reasons.push({ status, path, reason, ...(statement ? { statement } : {}) })
  const test = (pass: boolean, path: string, reason: string) =>
    add(pass ? 'eligible' : 'ineligible', path, reason)
  test(d.customerType === 'RESIDENTIAL', '/customerType', 'Residential customers only')
  test(d.fuelType === 'ELECTRICITY', '/fuelType', 'Electricity offers only')

  reasons.push(...availability(c, now))

  const match = (
    path: string,
    label: string,
    values: string[] | null,
    value: string | null | undefined,
  ) => {
    if (!values) add(check, path, 'Confirm accepted ' + label + ' values with the retailer')
    else if (!value) add(check, path, 'Confirm household ' + label)
    else {
      const found = values.some((x) => x.toLowerCase() === value.toLowerCase())
      test(found, path, label + ' ' + value + (found ? ' is listed' : ' is not listed'))
    }
  }
  match('/geography/includedPostcodes', 'postcode', c.includedPostcodes, site.postcode)
  if (!c.excludedPostcodes)
    add(check, '/geography/excludedPostcodes', 'Confirm malformed postcode exclusions')
  else if (c.excludedPostcodes.includes(site.postcode))
    add(
      'ineligible',
      '/geography/excludedPostcodes',
      'Postcode ' + site.postcode + ' is explicitly excluded',
    )
  match('/geography/distributors', 'distributor', c.distributors, site.distributor)

  const terms = c.terms ?? ''
  const termsPath = root + '/terms'
  if (d.electricityContract['terms'] !== undefined && !c.terms)
    add(check, termsPath, 'Confirm unreadable contract terms')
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
      site.networkTariff
        ? 'Confirm the retailer accepts network tariff ' + site.networkTariff
        : 'Find the household network tariff and confirm it is accepted',
    )
  if (
    /restricted plan|only available|must (?:be|have|meet)|eligibility criteria|qualifying system/i.test(
      terms,
    )
  )
    add(check, termsPath, 'Confirm additional sign-up restrictions in the contract')
  if (/smart meter/i.test(terms) && site.smartMeter !== true)
    add(check, termsPath, 'Confirm smart meter requirements or installation options')
  if (interpretation.vpp.participation === 'assumed-required')
    add(
      check,
      interpretation.leads.find((l) => l.kind === 'vpp')!.path,
      'Assume VPP participation and check equipment compatibility and dispatch terms',
    )

  if (!c.eligibility) add(check, root + '/eligibility', 'Confirm malformed eligibility conditions')
  const installation = clauses.find((x) => meterInstallation.test(x.description))
  for (const { item, path, description } of conditions) {
    if (/estimate based on/i.test(description)) {
      add(check, path, 'Check actual equipment requirements separately from estimate assumptions')
      continue
    }
    const type = item['type']
    if (
      type === 'EXISTING_SOLAR' ||
      type === 'EXISTING_BATTERY' ||
      type === 'EXISTING_SMART_METER'
    ) {
      const [label, present] =
        type === 'EXISTING_SOLAR'
          ? ['solar', site.solarPeakW > 0]
          : type === 'EXISTING_BATTERY'
            ? ['battery', home.battery !== null]
            : ['smart meter', site.smartMeter]
      if (
        (!present && /in the process of|or installing/i.test(description)) ||
        (type === 'EXISTING_SMART_METER' && installation && !present)
      )
        add(check, path, 'Check whether a pending installation meets the ' + label + ' condition')
      else if (present == null) add(check, path, 'Confirm existing ' + label)
      else test(present, path, 'Requires existing ' + label)
      if (item['description'] !== undefined || item['information'] !== undefined)
        add(
          check,
          path,
          'Check additional ' + label + ' qualifications with the retailer',
          description,
        )
    } else
      add(
        check,
        path,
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
      if (site.totalInverterW == null) add(check, pointer, 'Confirm total inverter capacity')
      else
        test(site.totalInverterW <= 10000, pointer, 'Total inverter capacity must not exceed 10 kW')
      if (site.governmentFit == null) add(check, pointer, 'Confirm government FiT status')
      else test(!site.governmentFit, pointer, 'Existing government FiT recipients are excluded')
    }
  }
  if (installation)
    add(check, installation.path, 'Check eligibility for the offered meter installation')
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
