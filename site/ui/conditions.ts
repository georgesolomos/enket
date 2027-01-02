import type { SignUp } from '../../src/national/terms.ts'
import { words } from '../format.ts'
import type { Row } from '../model.ts'

type Offer = Pick<Row['facts'], 'name' | 'signUp' | 'checks'>

const reasons: Record<SignUp, string> = {
  'Seniors Card': 'Seniors Card required',
  'solar and battery': 'Eligible solar and battery required',
  'VPP consent': 'VPP consent required at sign-up',
  'electric vehicle': 'EV required',
  'qualifying solar purchase': 'Qualifying solar purchase',
  membership: 'Membership required',
  'special sign-up channel': 'Partner sign-up required',
  'home business': 'Home business only',
  'new customers only': 'New customers only',
  'moving house': 'Moving house only',
  'other sign-up conditions': 'Check eligibility with the retailer',
}

// A name can help someone identify which programme to ask about.
// Only the catalogue's sign-up conditions decide whether to block an offer.
// January catalogue hints for otherwise unclassified joining terms.
// These prompts ask about a condition. They cannot establish eligibility.
const questions: [RegExp, string][] = [
  [/\bSolarBalance Choice\b/i, 'Check solar system size'],
  [/\bWHOLESAVE\b/i, 'Check income and concession rules'],
  [/\bZEROHERO VPP\b/i, 'Check battery and VPP eligibility'],
  [/^Solar Surplus$/i, 'Check feed-in contract and system size'],
  [/^Ezi Market\b/i, 'Check solar and battery size'],
  [/^Ezi Peak$/i, 'Check VPP connection'],
  [/\bSolar Sharer Offer\b/i, 'Check smart meter and opt-in terms'],
  [/\bENGIE\b.*\bPerks(?: Plus)? Elec\b/i, 'Check My NRMA eligibility'],
  [/^Battery \+ Solar: Variable Wholesale Prices/i, 'Check battery compatibility'],
  [/3rd Party/i, 'Check sign-up channel'],
  [/new & move cust/i, 'Check new customer or move-in terms'],
]
function otherReason({ name, checks }: Offer) {
  const partner = name.match(
    /\b(BP Fuel|Velocity|Westpac|(?:CBA )?Yello(?: Plus| Gold| Diamond)?|Movie Perks|Netflix)\b/i,
  )
  const question = questions.find(([pattern]) => pattern.test(name))
  if (question) return question[1]
  if (partner) return 'Check ' + partner[0] + ' eligibility'
  if (checks.includes('inverter capacity')) return 'Check inverter size'
  if (checks.includes('solar installation and timing'))
    return 'Check solar installation requirements'
  if (checks.includes('electric vehicle requirements')) return 'Check EV eligibility'
  if (checks.includes('approved installer')) return 'Check installer eligibility'
  if (checks.includes('home business customers only')) return 'Home business only'
  if (checks.includes('reliable internet')) return 'Check connection requirements'
  return reasons['other sign-up conditions']
}
function reason(facts: Offer, term: SignUp) {
  const { checks, name } = facts
  if (term === 'other sign-up conditions') return otherReason(facts)
  if (term === 'qualifying solar purchase' && checks.includes('approved installer'))
    return 'Qualifying solar purchase via approved installer'
  if (term === 'membership') {
    const member = name.match(/\b(FIRST|Everyday Rewards|My NRMA|Qantas|Velocity)\b/i)
    if (member) return member[0] + ' membership required'
  }
  if (term === 'special sign-up channel') {
    const channel = name.match(
      / - (Connect Now|My Connect|Residential Connections|One Big Switch|Comparable|Compare Club|Compare the Market|Go Switch|iSelect|One Click Switch|Cheap Bills|Electricity Monster)$/i,
    )
    if (channel) return 'Sign up via ' + channel[1]
    if (checks.includes('online signup')) return 'Online sign-up only'
    if (checks.includes('third-party signup only')) return 'Third-party sign-up only'
  }
  return reasons[term]
}

export function restrictionReason(facts: Offer) {
  return facts.signUp?.map((term) => reason(facts, term)).join(' · ')
}

const general = new Set([
  'meter',
  'network-tariff',
  'eligibility',
  'confirm-meter',
  'confirm-eligibility',
  'battery-access',
  'export-agreement',
  'controlled-load',
  'closed-to-new-customers',
  'enrolment-disputed',
])
const estimates: Record<string, string> = {
  'electronic bills and fee-free payment': 'Electronic bills and fee-free payment',
  'direct exports only, no government scheme':
    'Direct solar exports only, without a government feed-in tariff',
  'no optional GreenPower': 'Optional GreenPower excluded',
  'incentives and extra conditional credits excluded':
    'Extra incentives and conditional credits excluded',
  'AEST default': 'Rate times use AEST',
  'annual membership includes GST': 'Membership fee includes GST',
  'referral credit excluded': 'Referral credit excluded',
}
const descriptions: Record<string, string> = {
  'VPP terms allow remote battery control even if you set your own timers':
    'GloBird asks for consent at sign-up. Connection needs inverter details. Check when GloBird can override your timers.',
  'smart meter': 'Smart meter required',
  'smart-meter': 'Smart meter required',
  'net metering': 'Net metering required',
  'inverter capacity': 'Check the inverter limit',
  'reliable internet': 'Reliable internet required',
  'government feed-in scheme restrictions':
    'Check whether a government feed-in tariff affects eligibility',
  'confirm daily allowance and battery access':
    'Check the daily allowance and whether it covers battery charging',
  'confirm daily export threshold and reset': 'Check the daily export limit and when it resets',
  'export credit unresolved': 'Export credit unconfirmed',
  'access to the standing or regulated tariff': 'Ask whether you qualify for this regulated rate',
}
export function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
function covered(facts: Offer) {
  const skip = new Set<string>(facts.signUp)
  for (const term of facts.signUp ?? []) {
    if (term === 'electric vehicle') skip.add('electric vehicle requirements')
    if (term === 'home business') skip.add('home business customers only')
    if (term === 'qualifying solar purchase') skip.add('approved installer')
    if (term === 'membership') skip.add('loyalty membership')
    if (term === 'special sign-up channel')
      skip.add(facts.checks.includes('online signup') ? 'online signup' : 'third-party signup only')
  }
  return skip
}

/** Keep unfamiliar checks visible. Collapse only known modelling assumptions. */
export function planConditions(facts: Offer, checks: string[]) {
  const terms = new Set<string>()
  const assumptions = new Set<string>()
  const skip = covered(facts)
  for (const term of facts.signUp ?? []) terms.add(reason(facts, term))
  for (const check of checks) {
    if (general.has(check) || skip.has(check)) continue
    if (
      check === 'direct exports only, no government scheme' &&
      checks.some((c) => c.startsWith('Assumes no government'))
    )
      assumptions.add('Direct solar exports only')
    else if (Object.hasOwn(estimates, check)) assumptions.add(estimates[check]!)
    else if (
      /^(Uses Flow’s listed|Assumes the listed |Estimated supply and purchase prices |Assumes self-scheduled exports |Direct solar and stored solar share )/.test(
        check,
      )
    )
      assumptions.add(check)
    else
      terms.add(
        Object.hasOwn(descriptions, check) ? descriptions[check]! : capitalise(words([check])),
      )
  }
  return { terms: [...terms], assumptions: [...assumptions] }
}
