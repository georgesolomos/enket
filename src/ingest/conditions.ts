import { z } from 'zod'
import type { Recurring } from '../national/terms.ts'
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
/** Interpret explicit equipment and switching conditions only. Installation
 * in progress, customer identity, and non-equipment answers need confirmation. */
export function accessTerms(detail: Detail) {
  const c = detail.electricityContract
  const result = qualifications.safeParse(c['eligibility'])
  const requires = new Set<Recurring['requires'][number]>()
  const checks = new Set(['network-tariff', 'confirm-meter', 'confirm-eligibility'])
  if (detail['type'] !== 'MARKET') checks.add('access to the standing or regulated tariff')
  let closed = false
  for (const e of result.data ?? []) {
    const text = [e.information, e.description].join(' ')
    if (Object.hasOwn(rules, e.type)) checks.add(rules[e.type]!)
    if (e.type === 'EXISTING_CUST') closed = true
    if (/in the process of|or installing/i.test(text)) checks.add('solar installation and timing')
    else if (
      e.type === 'EXISTING_SOLAR' ||
      /must be net metered|only available to customers with (?:a )?solar|you have solar panels|available to eligible residential solar customers/i.test(
        text,
      )
    )
      requires.add('solar')
    if (
      e.type === 'EXISTING_BATTERY' ||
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
    if (/seniors? card/i.test(text)) checks.add('Seniors Card')
    if (/home business/i.test(text)) checks.add('home business customers only')
    if (/inverter/i.test(text)) checks.add('inverter capacity')
    if (/government|premium feed/i.test(text)) checks.add('government feed-in scheme restrictions')
    if (/installer/i.test(text)) checks.add('approved installer')
    if (/internet/i.test(text)) checks.add('reliable internet')
  }
  if (/seniors/i.test(detail.displayName)) checks.add('confirm Seniors Card requirements')
  if (/\bEV\b|EASYEV/i.test(detail.displayName)) checks.add('electric vehicle requirements')
  if (/\bEV[ -]off[ -]?peak/i.test(JSON.stringify(c.tariffPeriod)))
    checks.add('electric vehicle eligibility for the overnight rate')
  const conflict = requires.has('solar') && requires.has('no-solar')
  const enrolment: Recurring['enrolment'] =
    conflict || !result.success ? 'disputed' : closed ? 'closed' : 'conditional'
  return { checks: [...checks], requires: conflict ? [] : [...requires], enrolment }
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
/** Reconcile a 100% GreenPower package with the matching 14.28 c/day
 * inclusive fee. Return the other fees untouched on a mismatch. */
export function bundledFees(c: Detail['electricityContract']) {
  const items = fees.safeParse(c['fees']).data
  const charges = items?.filter(
    (x) =>
      x.type === 'OTHER' &&
      x.term === 'FIXED' &&
      x.amount === '0.14' &&
      /GreenPower accredited program a daily charge of 14\.28c \(inc GST\)/.test(x.description),
  )
  if (
    !items ||
    charges?.length !== 1 ||
    !green.safeParse(c['greenPowerCharges']).success ||
    !/100% of your electricity will be matched with GreenPower/.test(
      JSON.stringify(c['incentives'] ?? []),
    )
  )
    return { remaining: c['fees'] }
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
/** Ordinary continuing supply with electronic bills and fee-free payment.
 * Report unresolved recurring fees independently of metering and energy. */
export function feeTerms(value: unknown) {
  const f = fees.safeParse(value)
  if (!f.success) return { hold: true, annual: null }
  let annual: string | null = null
  for (const { term, type, description, amount } of f.data) {
    if (
      type === 'MEMBERSHIP' &&
      term === 'ANNUAL' &&
      amount &&
      /^\d+(?:\.\d{1,2})?$/.test(amount) &&
      /inc(?:luding|l)?\.?\s*GST/i.test(description) &&
      !annual
    ) {
      annual = amount
      continue
    }
    if (
      type === 'MEMBERSHIP' &&
      term === 'FIXED' &&
      amount === '300.00' &&
      description === 'Membership of $25 per month (inc. GST) to access these wholesale rates.' &&
      !annual
    ) {
      annual = amount
      continue
    }
    if (incidental.has(type) && ['FIXED', 'PERCENT_OF_BILL'].includes(term)) continue
    if (
      type === 'OTHER' &&
      /wasted visit|network connection fee|paper|printed bill|special read|post office|move[ -]|moving|card|meter read|read fee|over the counter|disconnection|payment|installation|customer-initiated|historical billing|after the first year/i.test(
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
  return { hold: false, annual }
}
