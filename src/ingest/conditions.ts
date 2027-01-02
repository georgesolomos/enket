import { z } from 'zod'
import type { Recurring, SignUp } from '../national/terms.ts'
import type { Detail } from './source.ts'

const restriction = z.object({
  type: z.string(),
  information: z.string().optional(),
  description: z.string().optional(),
})
const qualifications = z.array(restriction).default([])
const rules: Record<string, string> = {
  THIRD_PARTY_ONLY: 'third-party signup only',
  NEW_CUSTOMER: 'new customers only',
  LOYALTY_MEMBER: 'loyalty membership',
  ORG_MEMBER: 'organisation membership',
  SENIOR_CARD: 'Seniors Card',
  EXISTING_SMART_METER: 'smart meter',
  ONLINE_ONLY: 'online signup',
  SPORT_CLUB_MEMBER: 'sports club membership',
  EXISTING_CUST: 'existing customers only',
}

// January feed review in audit/market/eligibility.md. Match ordinary
// clauses narrowly. An unknown qualification stays inspectable.
// Assume the standard retailer tariff unless the household needs a
// legacy credit. Do not discard a second condition in the same clause.
const ordinary = [
  /^Not be receiving a feed-in tariff under any government scheme\.\uFFFD?$/i,
  /^Offer available to residential customers with a smart\/digital meter and not receiving a feed-in tariff under a government scheme\. Origin can help arrange a meter upgrade if required\.$/i,
  /^To be eligible for this offer your solar PV system must be net metered and must not be receiving a government funded feed-in tariff\. If you remove your solar PV system from the supply address during the benefit period the offer will continue but you won’t receive the feed-in tariff\.$/i,
  /^This offer is available to (?:customers on a residential tariff|residential customers) with a smart meter, currently within the [a-z ]+ distribution zone with applicable network tariff\. (?:For more information contact (?:131 806|1300 115 866)|To take up this offer, call Red Energy on 131 806 or request a call back from www\.redenergy\.com\.au\/plans)\.$/i,
  /^Available to Residential customers in the [a-z ]+ distribution area\. Offer subject to the having the necessary metering system configuration\.$/i,
  /^Eligibility and availability criteria apply, including that this offer is only for residential customers who are located within the relevant distribution area with the appropriate network tariff\(s\) and metering installation and configuration\.$/i,
  /^Offer is only available to smart meters\. Available to residential customers whose premises are connected to the distribution network in which this offer is published\.$/i,
  /^The details in this fact sheet are for residential customers located in the distribution area outlined with an eligible smart meter\.$/i,
  /^The details presented in this fact sheet are for a residential customers located in the distribution area outlined with a metering configuration as described$/i,
  /^This Energy Plan is available to eligible residential customers with an applicable network tariff\. Select existing customers can sign up through MyAccount or the Alinta Energy app\.$/i,
  /^This Energy Plan is only available to residential customers with a smart meter and an applicable network tariff\.$/i,
  /^This offer applies to customers with (?:a smart meter and )?an applicable network tariff(?: and a smart meter)?\.(?: For (?:full eligibility criteria, or for )?further information about the terms and conditions applicable to this energy offer, please contact AGL on 131 245 or visit agl\.com\.au\.)?$/i,
  /^This offer is available to residential customers with a smart meter in Victoria on an applicable network tariff\.$/i,
  /^To be eligible for this plan the Premises must be in Victoria and have a smart meter on site\. This plan is restricted to residential customers only\.$/i,
  /^You agree to move to time-of-use pricing\. If you do not have a smart meter we will install one for you\.$/i,

  /^You must have a smart meter installed at your property\. Properties with an MRAM, MRIM or Basic meter will not be eligible for this plan\.$/i,
  /^A smart\/digital meter is required to access this Energy Plan\. Origin can help arrange a meter upgrade if you don't have one already\.$/i,
  /^This is a Smart meter plan\. Customer must agree to the installation of a smart meter if a smart meter is not already installed at the premises\.$/i,
  /^This Energy Plan is available to residential customers only\. Your supply address must have a compatible smart meter(?: that can be read remotely)?\.$/i,
  /^This offer applies to residential customers with a communicating smart meter on an applicable network tariff\.$/i,
  /^Not available for all areas or property types$/i,
  /^The details in this fact sheet are for residential customers located in the distribution area outlined with the meter configuration described\.$/i,
  /^Available to residential customers whose premises are connected to the distribution network in which this offer is published\. No other eligibility conditions apply\.?$/i,
  /^This offer is only available to residential electricity customers with an applicable network tariff\.(?: Monthly e-billing required\.)?$/i,
  /^This offer is available to customers within the [a-z ]+ distribution zone with the applicable network tariff and meter configuration\.$/i,
  /^This offer is available to residential customers (?:currently )?within the [a-z ]+ distribution zone with applicable network tariff\. (?:For more information contact (?:131 806|1300 115 866)|To take up this offer or for more information you will need to phone Red Energy on 131 ?806 or visit https:\/\/www\.redenergy\.com\.au\/products)\.?$/i,
  /^To be eligible for this plan you must be a residential customer; communicate with us and receive your bills electronically; and is subject to having the necessary metering system configuration\.$/i,
  /^Offer only available to customers with solar panels, battery and smart meter\. Usage price estimate based on a typical household solar system of 5kW and battery system of 12\.5kWh\.$/i,
  /^Offer only available to residential customers\. Only available to premises already on a TOU 5 day tariff\.$/i,
  /^This standing offer is available to customers in [a-z ]+'s distribution region (?:on a smart meter and on|who have a smart meter and are on) the regulated residential time of use tariff(?: with controlled load 1)?\.$/i,

  /^This plan is available to residential customers with an eligible electricity smart meter\. Other conditions apply - call 133456 to check if you are eligible\.$/i,
  /^This offer is available to customers with an applicable network tariff\. If you are not sure which network tariff you have, please contact us or sign-up online to check this offer is available to you\.$/i,
  /^Customers must have an interval meter, and single-site\.$/i,
  /^Available to all customers on the applicable network tariff code\.?$/i,
  /^This Energy Plan is available to eligible residential customers with an applicable network tariff\.$/i,
  /^You are not eligible for this offer if you have Solar installed at the premise\.$/i,
  /^Usage price estimate based on a typical household solar system of 5kW and battery system of 12\.5kWh\.$/i,
  /^The pricing estimate is for households without a solar or battery system\.?$/i,

  /^(?:generally available|offer only available to residential customers|available to new and existing Sumo residential customers)\.?$/i,
  /^(?:you must have a smart \(remotely-read advanced\) meter|if you do not have a smart meter we will install one for you|this offer is available to residential customers who have a smart meter)\.?$/i,
  /^(?:this (?:energy plan|offer) is (?:only )?available to (?:residential )?customers with an applicable network tariff|this offer is available to customers within the relevant distribution zone with the applicable network tariff and meter type)\.?$/i,
  /^This offer is available to residential customers who are located within the relevant distribution area with the appropriate network tariff\(s\) and metering installation and configuration\. For more details about the eligibility criteria, please contact CovaU on 1300 689 866\.$/i,
  /^Offer available to residential customers with eligible network tariff\. Call us on 13 24 61 to determine eligibility and available tariff options\.$/i,
  /^This plan is best suited to properties with a battery\. You must have an export register to access this plan\.$/i,
  /^(?:To be eligible for this offer )?your solar PV system must be net metered(?: and must not be receiving a (?:premium|government funded) feed-in tariff)?\.?$/i,
  /^Your solar PV system must not exceed 50 ?kW of inverter capacity or must be limited to 50 ?kW of export\.$/i,
  /^You have solar panels and your solar system is net metered\.$/i,
  /^(?:customer must agree to electronic billing|only available to customers who opt to receive e-billing\/correspondence via email on sign up \(but can cancel these at any time and still receive the offer\))\.?$/i,
]

const meterOnly = [
  ...ordinary,
  /^(?:Customer must have an existing smart meter|Offer only available to customers who have a Smart Meter|You must have a remotely read interval meter \(smart meter\)|Smart meter \(no sub-meter\)|Available to customers with an eligible smart meter only|You must have an eligible smart meter|A compatible smart meter is required)\.?$/i,
  /^(?:This time of use plan is available to eligible customers|This plan is available to residential customers) with a compatible smart meter\.$/i,
  /^This is a (?:Market|Standing) Offer available to residential customers in the \[[a-z ]+\] Network\. Must have a smart meter\.$/i,
]
function benefitOnly(text: string) {
  return (
    text ===
      "Credit will only be applied if you haven't received a credit in the previous 12 months" ||
    /^To be eligible to receive the sign-up credit (?:associated with|for) this plan, you must be a residential customer who has not held an electricity market contract with Powershop for the premises within the previous 12 months\. For full terms, see https:\/\/www\.powershop\.com\.au\/customer-terms-and-conditions\/energy-offers-terms-and-conditions$/.test(
      text,
    )
  )
}
// Only known short field captions can accompany an ordinary description.
const labels = new Set([
  'You are a residential customer',
  'Smart meter installation',
  'Solar System',
  'Smart Meter',
  'Smart or Digital Meter',
  'Area Availability',
  'Residential with smart meter',
  'Electricity meter requirement',
  'EV/price estimate',
  'SOHO',
  'Net metered Solar PV system',
  'Net metered Solar system',
  'Solar PV system',
  'Tariff',
  'Export Register',
  'Electric Vehicle requirement',
  'Price estimate',
  'Electronic-billing requirement',
  'Smart Meter Installation',
  'No Solar or Battery',
  'Non-Solar Eligibility',
  'Eligibility criteria applies',
  'Credit Time Frame',
  'Efulfillment',
  'Other',
  'You are eligible',
  'Moving house',
  'Comparators only',
  'New AGL Customers (only)',
  'New to AGL & Move-in customers',
  'New and Moving Customers Only',
  'Everyday Rewards Membership',
])
function qualification(e: z.infer<typeof restriction>): SignUp | undefined {
  const text = (e.description || e.information || '').trim().replace(/\s+/g, ' ')
  if (e.type === 'EXISTING_CUST') return
  if (e.type === 'NEW_CUSTOMER') return 'new customers only'
  if (e.type === 'THIRD_PARTY_ONLY' || e.type === 'ONLINE_ONLY') return 'special sign-up channel'
  if (
    e.type === 'ORG_MEMBER' &&
    text === 'You must be a NSW Seniors cardholder' &&
    e.information === 'NSW Seniors'
  )
    return 'Seniors Card'
  if (['ORG_MEMBER', 'LOYALTY_MEMBER', 'SPORT_CLUB_MEMBER'].includes(e.type)) return 'membership'
  if (e.type === 'SENIOR_CARD' && !text) return 'Seniors Card'
  if (e.type === 'SENIOR_CARD' && /electric vehicle|must own an EV/i.test(text))
    return 'other sign-up conditions'
  if (e.description && e.information && !labels.has(e.information))
    return 'other sign-up conditions'
  if (
    ![
      'SENIOR_CARD',
      'OTHER',
      'EXISTING_SMART_METER',
      'EXISTING_SOLAR',
      'EXISTING_BATTERY',
    ].includes(e.type)
  )
    return 'other sign-up conditions'
  if (e.type === 'OTHER' && benefitOnly(text)) return
  return statedCondition(e.type, text)
}
function statedCondition(type: string, text: string): SignUp | undefined {
  if (/available to new customers|new AGL customers/i.test(text)) return 'new customers only'
  if (
    /must purchase an eligible solar PV system from an Origin approved solar installer/i.test(text)
  )
    return 'qualifying solar purchase'
  if (/home business|hold an active ABN/i.test(text)) return 'home business'
  if (/moving house|new supply address/i.test(text)) return 'moving house'
  if (/only available (?:by signing up with|when signing up through|through)/i.test(text))
    return 'special sign-up channel'
  if (/third party|one big switch|residential connections/i.test(text))
    return 'special sign-up channel'
  if (/membership|rewards member|member of/i.test(text)) return 'membership'
  if (
    /^(?:Offer available to customers with a Seniors Card only|To be eligible for this offer you must be a current Seniors Card member\. If you are no longer eligible for this offer, we can end your energy plan\.|The details in this fact sheet are for residential customers located in the distribution area outlined with the meter configuration described\. Must be a VIC Seniors cardholder\.?)$/i.test(
      text,
    )
  )
    return 'Seniors Card'
  if (
    /^Offer only available to customers with Seniors Card and an applicable network tariff\. This offer applies to customers with an applicable network tariff\. For solar feed-in tariff eligibility, or for further information about the terms and conditions applicable to this energy offer, please contact AGL on 131 245 or visit agl.com.au\.$/i.test(
      text,
    )
  )
    return 'Seniors Card'
  if (
    /^(?:Customer must have an EV|Offer only available to customers with solar panels, battery, EV and smart meter)\. Usage price estimate based on a typical household solar system of 5kW, battery system of 12\.5kWh and an EV with an average driving distance of 13,800km per vehicle per year, with a conversion of 20kWh per 100km$/.test(
      text,
    ) ||
    /^You must have an Electric Vehicle charging at your property\. You must have an eligible smart meter\. For eligibility criteria call 133456\.$/.test(
      text,
    ) ||
    /^(?:Must own an electric vehicle|This offer applies to residential customers with an electric vehicle and a communicating smart meter on an applicable network tariff|You must have an electric vehicle \(EV\), either fully electric or plug-in Hybrid \(PHEV\) and a smart \(remotely-read advanced\) meter)\.$/i.test(
      text,
    )
  )
    return 'electric vehicle'
  return equipmentOrAddress(type, text) ? undefined : 'other sign-up conditions'
}
function equipmentOrAddress(type: string, text: string) {
  if (
    type === 'EXISTING_SOLAR' &&
    /^Usage price estimate based on a typical household solar system of \d+kW\.$/.test(text)
  )
    return true
  if (
    type === 'EXISTING_SOLAR' &&
    (/^Solar Max is for electricity only and is available to eligible residential solar customers not receiving any Government feed-in-tariff\.$/i.test(
      text,
    ) ||
      /^For further information see https:\/\/www\.energyaustralia\.com\.au\/home\/electricity-and-gas\/compare-electricity-and-gas-plans\/solar-max\.$/.test(
        text,
      ))
  )
    return true
  if (type === 'EXISTING_SMART_METER' && (!text || meterOnly.some((p) => p.test(text)))) return true
  if (
    /^EXISTING_(SOLAR|BATTERY)$/.test(type) &&
    (!text || /^Customer must have existing (solar panels|battery)$/i.test(text))
  )
    return true
  if (
    type === 'OTHER' &&
    text.split(/(?<=\.)(?=Your )/).every((part) => ordinary.some((pattern) => pattern.test(part)))
  )
    return true
  return false
}

function inspectEquipment(
  type: string,
  text: string,
  requires: Set<Recurring['requires'][number]>,
  checks: Set<string>,
  term: SignUp | undefined,
) {
  if (/in the process of|or installing/i.test(text)) checks.add('solar installation and timing')
  else if (
    type === 'EXISTING_SOLAR' ||
    /must be net metered|only available to customers with (?:a )?solar|you have solar panels|available to eligible residential solar customers/i.test(
      text,
    )
  )
    requires.add('solar')
  if (
    type === 'EXISTING_BATTERY' ||
    /only available to customers with solar panels, battery/i.test(text)
  )
    requires.add('battery')
  if (/not eligible for this offer if you have solar installed/i.test(text))
    requires.add('no-solar')
  if (/\bEV\b|electric vehicle/i.test(text)) checks.add('electric vehicle requirements')
  if (/must have installed an eligible battery and solar-PV/i.test(text)) {
    requires.add('solar')
    requires.add('battery')
  }
  if (/smart meter|smart\/digital meter/i.test(text)) checks.add('smart meter')
  if (/must have an export register/i.test(text)) checks.add('export register')
  if (term === 'Seniors Card' || /seniors? card/i.test(text)) checks.add('Seniors Card')
  if (/home business/i.test(text)) checks.add('home business customers only')
  if (/inverter/i.test(text)) checks.add('inverter capacity')
  if (/government|premium feed/i.test(text))
    checks.add(
      'Assumes no government feed-in tariff. If you receive one, check eligibility before switching.',
    )
  if (/must be net metered/i.test(text)) checks.add('net metering')
  if (/installer/i.test(text)) checks.add('approved installer')
  if (/internet/i.test(text)) checks.add('reliable internet')
}

// January 2027 direct channels, audit/market/switching.md. These are
// checks for a prospective switch. A bill or a prior account cannot
// establish new customer status or entitlement to a welcome credit.
function directSwitch(detail: Detail, e: z.infer<typeof restriction>, checks: Set<string>) {
  if (detail['type'] !== 'MARKET') return false
  const { type, description, information } = e
  if (
    detail.brand === 'sumo-power' &&
    type === 'OTHER' &&
    !description &&
    information === 'Available exclusively to new customers via our website.'
  ) {
    checks.add(
      'New customers only. Join on the Sumo website. Returning customers should check eligibility.',
    )
    return true
  }
  if (information !== undefined) return false
  if (detail.brand === 'sumo-power') {
    if (
      type === 'NEW_CUSTOMER' &&
      description ===
        'Available to new customers setting up a Sumo residential account who meet our credit requirements (a satisfactory credit check).'
    ) {
      checks.add(
        'New Sumo residential account and satisfactory credit check required. Returning customers should check eligibility.',
      )
      return true
    }
    if (
      type === 'ONLINE_ONLY' &&
      description?.replace(/\.$/, '') ===
        'Offer only available to customers who sign up via the Sumo website'
    ) {
      checks.add('Join on the Sumo website only.')
      return true
    }
  }
  if (detail.brand !== 'actewagl') return false
  if (
    type === 'NEW_CUSTOMER' &&
    description ===
      'This offer is only available via phone through the ActewAGL Contact Centre or in person at the ActewAGL Energy Bar.'
  ) {
    checks.add(
      'Call the ActewAGL Contact Centre or visit the Energy Bar. Confirm new customer status, including if returning.',
    )
    return true
  }
  if (type === 'NEW_CUSTOMER' && description === 'This offer is for new ActewAGL customers only.') {
    checks.add('New ActewAGL customers only. Returning customers should check eligibility.')
    return true
  }
  if (
    type === 'ONLINE_ONLY' &&
    description === 'Plan only available via retailer website sign-up.'
  ) {
    checks.add('Join on the ActewAGL website only.')
    return true
  }
  return false
}

/** Interpret explicit equipment and switching conditions only. Installation
 * in progress, customer identity, and non-equipment answers need confirmation. */
export function accessTerms(detail: Detail) {
  const c = detail.electricityContract
  const result = qualifications.safeParse(c['eligibility'])
  const requires = new Set<Recurring['requires'][number]>()
  const checks = new Set(['network-tariff', 'confirm-meter', 'confirm-eligibility'])
  if (detail['type'] !== 'MARKET') checks.add('access to the standing or regulated tariff')
  const signUp = new Set<SignUp>()
  let closed = false
  for (const e of result.data ?? []) {
    const text = [e.information, e.description].join(' ')
    if (directSwitch(detail, e, checks)) continue
    if (text.includes('Offer not available for current My NRMA members.')) {
      checks.add(
        'Current My NRMA members cannot join. Check the NRMA terms, privacy policy, and email requirement.',
      )
      signUp.add('other sign-up conditions')
    }
    if (/Westpac/i.test(text))
      checks.add('Westpac customers only. Check the account and minimum stay.')
    if (text.includes('Customer must agree to electronic billing.'))
      checks.add('Electronic billing required.')
    const term = qualification(e)
    if (term) signUp.add(term)
    if (term !== 'Seniors Card' && Object.hasOwn(rules, e.type)) checks.add(rules[e.type]!)
    if (e.type === 'EXISTING_CUST') closed = true
    inspectEquipment(e.type, text, requires, checks, term)
  }
  if (detail.brand === 'sumo-power') {
    const credit =
      /sign-up credit of \$(120|170|300) \(incl. GST\) for new customers.*six \(6\) months/.exec(
        JSON.stringify(c['incentives'] ?? []),
      )
    if (credit)
      checks.add(
        `$${credit[1]} one-off credit excluded. Check the promo code, previous supply at this address, and six active months.`,
      )
  }
  if (
    detail.brand === 'engie' &&
    JSON.stringify(c['incentives'] ?? []).includes(
      'one-off welcome credit of $220, on your first electricity bill, provided you have not received a welcome credit from us in the past 12 months.',
    )
  ) {
    checks.add(
      '$220 first-bill credit excluded. Check eligibility and any welcome credit received in the past 12 months.',
    )
  }
  const terms = String(c['terms'] ?? '')
  if (/hold an active ABN/i.test(terms)) signUp.add('home business')
  if (/NAB personal banking customer/i.test(terms)) signUp.add('membership')
  if (/sign up a new supply address/i.test(terms)) signUp.add('moving house')
  if (/electric vehicle charging at your property/i.test(terms)) signUp.add('electric vehicle')
  // A title can flag missing evidence, never establish the terms.
  if (/seniors/i.test(detail.displayName) && !signUp.has('Seniors Card')) {
    checks.add('confirm Seniors Card requirements')
    signUp.add('other sign-up conditions')
  }
  if (/home business/i.test(detail.displayName)) signUp.add('home business')
  if (/for current FIRST/i.test(detail.displayName)) signUp.add('membership')
  if (/solar partner plus/i.test(detail.displayName) && !signUp.has('qualifying solar purchase'))
    signUp.add('other sign-up conditions')
  if (/\bEV\b|EASYEV/i.test(detail.displayName) && !signUp.has('electric vehicle'))
    signUp.add('other sign-up conditions')
  if (/\bEV\b|EASYEV/i.test(detail.displayName)) checks.add('electric vehicle requirements')
  const overnight = /\bEV[ -]off[ -]?peak/i.test(JSON.stringify(c.tariffPeriod))
  if (overnight) checks.add('electric vehicle eligibility for the overnight rate')
  for (const term of signUp) checks.add(term)
  const conflict = requires.has('solar') && requires.has('no-solar')
  const enrolment: Recurring['enrolment'] =
    conflict || !result.success ? 'disputed' : closed ? 'closed' : 'conditional'
  return {
    signUp: [...signUp],
    overnight,
    checks: [...checks],
    requires: conflict ? [] : [...requires],
    enrolment,
  }
}

const percent = z.object({ rate: z.string().regex(/^(?:0(?:\.\d{1,2}0*)?|1(?:\.0+)?)$/) })
const discount = z.object({
  type: z.enum(['GUARANTEED', 'CONDITIONAL']),
  category: z.string().optional(),
  methodUType: z.enum(['percentOfBill', 'percentOfUse', 'fixedAmount']),
  percentOfBill: percent.optional(),
  percentOfUse: percent.optional(),
  description: z.string().default(''),
  endDate: z.never().optional(),
})
/** Keep one-off credits separate. Rates are fractions of the bill or
 * energy charges. A conditional discount never establishes payment. */
export function discounts(value: unknown, benefit: unknown) {
  const parsed = z.array(discount).default([]).safeParse(value)
  if (!parsed.success) return null
  if (
    parsed.data.length &&
    benefit !== undefined &&
    !['Ongoing', '1 Year', '12 months'].includes(String(benefit))
  )
    return null
  const payment = { debit: 0, onTime: 0 }
  let bill = 0,
    usage = 0,
    supply = 0,
    extra = false
  for (const d of parsed.data) {
    if (/estimate|varies|will vary/i.test(d.description)) return null
    if (d.methodUType === 'fixedAmount') {
      if (d.type === 'CONDITIONAL') {
        extra = true
        continue
      }
      if (!/50% discount off their electricity supply charges/i.test(d.description) || supply)
        return null
      supply = 50
      continue
    }
    const rate = d[d.methodUType]?.rate
    if (!rate) return null
    const pct = Math.round(Number(rate) * 100)
    if (d.type === 'GUARANTEED') {
      if (bill || usage || supply) return null
      if (d.methodUType === 'percentOfUse') usage = pct
      else bill = pct
    } else if (d.methodUType !== 'percentOfBill') return null
    else if (d.category === 'PAY_ON_TIME' && !payment.onTime) payment.onTime = pct
    else if (d.category === 'DIRECT_DEBIT' && !payment.debit) payment.debit = pct
    else extra = true
  }
  if ((bill || usage || supply) && (payment.debit || payment.onTime)) return null
  if (payment.debit + payment.onTime > 100) return null
  return {
    payment: payment.debit || payment.onTime ? payment : null,
    guaranteed: bill || usage || supply ? { bill, usage, supply } : null,
    extra,
  }
}

// Some v3 discounts explicitly describe the percentage as an estimate.
// Apply the stated inclusive cents only to the named daily general hours.
export function daytimeRebate(value: unknown) {
  const item = z.tuple([discount]).safeParse(value).data?.[0]
  if (!item || item.type !== 'GUARANTEED' || item.methodUType !== 'percentOfUse') return
  const found =
    /Daytime Rebate period of (10|11)am - ([234])pm daily\. Credit of (\d{1,2})\.(\d{1,2})c\/kWh \(inc GST\).*all year, between \1am and \2pm applies to usage charges only, and excludes controlled load\./i.exec(
      item.description,
    )
  if (!found) return
  return {
    from: found[1] + ':00',
    until: String(Number(found[2]) + 12) + ':00',
    price: '0.' + found[3]!.padStart(2, '0') + found[4],
  }
}

const fees = z
  .array(
    z.object({
      type: z.string(),
      term: z.string(),
      description: z.string().default(''),
      amount: z.string().optional(),
    }),
  )
  .default([])
// A rounded OTHER fee and a precise fixed daily GreenPower tier
// describe the same inclusive charge. Use it once on the bundled offer.
const green = z.tuple([
  z.object({
    type: z.literal('FIXED_PER_DAY'),
    scheme: z.literal('GREENPOWER'),
    tiers: z.tuple([z.object({ amount: z.literal('0.1428'), percentGreen: z.literal('1') })]),
  }),
])
// ENGIE bundles, 2 January 2027. The owner accepts the published
// GST-inclusive daily charge for both presentations of the same fee.
// The weekly amount must agree to the nearest cent over seven days.
const weeklyGreen = z.tuple([
  z.object({
    type: z.literal('FIXED_PER_WEEK'),
    scheme: z.literal('GREENPOWER'),
    tiers: z.tuple([z.object({ amount: z.literal('1.00'), percentGreen: z.literal('1.0') })]),
    description: z
      .string()
      .regex(
        /^To participate in the GreenPower accredited program a daily charge of 14\.28c \(inc GST\) will be applied to your[ \uFFFD]electricity bill\.$/,
      ),
  }),
])
/** Reconcile a 100% GreenPower package with the matching 14.28 c/day
 * inclusive fee. Return the other fees untouched on a mismatch. */
export function bundledFees(c: Detail['electricityContract'], brand: string) {
  const items = fees.safeParse(c['fees']).data
  const included = /100% of your electricity will be matched with GreenPower/.test(
    JSON.stringify(c['incentives'] ?? []),
  )
  const charges = items?.filter(
    (x) =>
      x.type === 'OTHER' &&
      x.term === 'FIXED' &&
      x.amount === '0.14' &&
      /GreenPower accredited program a daily charge of 14\.28c \(inc GST\)/.test(x.description),
  )
  if (
    included &&
    brand === 'engie' &&
    items &&
    !items.some((x) => /greenpower/i.test(x.description)) &&
    weeklyGreen.safeParse(c['greenPowerCharges']).success
  )
    return { remaining: items, greenDaily: '0.1428' }
  if (
    !items ||
    charges?.length !== 1 ||
    !green.safeParse(c['greenPowerCharges']).success ||
    !included
  )
    return { remaining: c['fees'], unresolvedGreen: included }
  return { remaining: items.filter((x) => x !== charges[0]), greenDaily: '0.1428' }
}
const incidental = new Set([
  'CONNECTION',
  'DISCONNECTION',
  'RECONNECTION',
  'LATE_PAYMENT',
  'DD_DISHONOUR',
  'CHEQUE_DISHONOUR',
  'PAPER_BILL',
  'CC_PROCESSING',
  'DISCONNECT_NON_PAY',
  'DISCONNECT_MOVE_OUT',
  'EXIT',
  'PAYMENT_PROCESSING',
])
// January 2027, audit/market/switching.md. Compare the ongoing year.
// Only a matching fee and waiver establish the later My NRMA amount.
const renewal =
  'After the first year, the Annual Membership cost of $5.00 (incl. GST) will be added to your bill annually.'

function annualMembership(fee: z.infer<typeof fees>[number]) {
  const { amount, term, description } = fee
  if (!amount || !/^\d+(?:\.\d{1,2})?$/.test(amount)) return null
  if (
    term === 'FIXED' &&
    amount === '300.00' &&
    description === 'Membership of $25 per month (inc. GST) to access these wholesale rates.'
  )
    return amount
  if (term !== 'ANNUAL') return null
  if (/^(?:Annual membership fee )?\(?(?:inc\.|including) GST\)?\.?$/i.test(description))
    return amount
  if (
    amount === '264.00' &&
    description ===
      'Ezi Market membership fee of $264.00 per year including GST. This fee is included in the estimated annual cost.'
  )
    return amount
  // Only reconcile an explicit inclusive monthly amount to an annual
  // field. A second amount, supply inclusion, or waiver needs review.
  const monthly =
    /^(?:Membership of )?\$(\d{1,9})(?:\.(\d{1,2}))? (?:a|per) month (?:inc\. GST|\(inc\. GST\) to access these wholesale rates\.)$/.exec(
      description,
    )
  if (!monthly) return null
  const cents = Number(monthly[1]) * 100 + Number((monthly[2] ?? '').padEnd(2, '0'))
  return cents * 12 === Math.round(Number(amount) * 100) ? amount : null
}

/** Ordinary continuing supply with electronic bills and fee-free payment.
 * Report unresolved recurring fees independently of metering and energy. */
export function feeTerms(value: unknown, incentives?: unknown) {
  const waivers = Array.isArray(incentives)
    ? incentives.filter(
        (item) =>
          typeof item?.eligibility === 'string' &&
          item.eligibility.includes(
            'My NRMA Rewards Membership will be complimentary for one year',
          ),
      )
    : []
  const waiver = waivers.length > 0
  if (waiver && (waivers.length !== 1 || !waivers[0].eligibility.endsWith(renewal)))
    return { hold: true, annual: null }
  const f = fees.safeParse(value)
  if (!f.success) return { hold: true, annual: null }
  let annual: string | null = null
  for (const { term, type, description, amount } of f.data) {
    if (type === 'MEMBERSHIP') {
      if (waiver || annual !== null) return { hold: true, annual: null }
      annual = annualMembership({ term, type, description, amount })
      if (annual === null) return { hold: true, annual: null }
      continue
    }
    if (type === 'OTHER' && /membership/i.test(description)) {
      if (
        term !== 'FIXED' ||
        description !== renewal ||
        amount !== '5.00' ||
        annual !== null ||
        !waiver
      )
        return { hold: true, annual: null }
      annual = amount
      continue
    }
    if (incidental.has(type) && ['FIXED', 'PERCENT_OF_BILL'].includes(term)) continue
    if (
      type === 'OTHER' &&
      /wasted visit|network connection fee|paper|printed bill|special read|post office|move[ -]|moving|card|meter read|read fee|over the counter|disconnection|payment|installation|customer-initiated|historical billing/i.test(
        description,
      ) &&
      !/per (?:day|month|year)|daily charge/i.test(description)
    )
      continue
    if (
      type === 'OTHER' &&
      amount !== undefined &&
      /^0+(?:\.0+)?$/.test(amount) &&
      /fees page|other fees|usage aggregated/i.test(description)
    )
      continue
    return { hold: true, annual }
  }
  if (waiver && annual !== '5.00') return { hold: true, annual: null }
  return { hold: false, annual, ...(waiver && { waiver }) }
}
