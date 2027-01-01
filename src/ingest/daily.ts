import { z } from 'zod'
import { dailyEndpoint, type DailyVersion } from '../home/catalogue.ts'
import { dailyProfile } from '../home/pilot-daily.ts'
import { extract, missingUnit, type Band } from '../interpret/bands.ts'
import { interpret } from '../interpret/rules.ts'
import type { Selection } from './catalogue.ts'
import type { Observation } from './credits.ts'
import { canonical, hash } from './store.ts'
import { noonSchedule } from './windows.ts'

// Lumo requires a separate primary-load review. Do not extrapolate dated
// wording or a changed load restriction to both days.
const primaryLoad = z.tuple([
  z.object({
    description: z
      .string()
      .regex(/\b24\s*kwh\b/i)
      .regex(/per day|\/day|daily/i)
      .regex(/\b12pm-3pm\b/i)
      .regex(/primary load/i)
      .regex(/reasonable use/i),
    startDate: z.never().optional(),
    endDate: z.never().optional(),
  }),
])
const disputedHours = (from: '11:00' | '23:00') =>
  z.tuple([
    z.object({
      description: z
        .string()
        .regex(/\b24\s*kwh\b/i)
        .regex(from === '11:00' ? /\b11am-2pm\b/i : /\b11pm-2pm\b/i),
      startDate: z.never().optional(),
      endDate: z.never().optional(),
    }),
  ])
const smartMeter = z.tuple([z.object({ type: z.literal('EXISTING_SMART_METER') })])

const other = z.tuple([z.object({ type: z.literal('OTHER') })])
type Reviews = Pick<
  Selection,
  | 'accessReview'
  | 'primaryLoadSha256'
  | 'conflictingHoursSha256'
  | 'marketTermsSha256'
  | 'solarSharerSha256'
  | 'fixedPriceSha256'
  | 'excessBand'
>

// A reviewed name must uniquely identify the checked shoulder band. Neither
// proximity nor equal prices can establish the link from the free period.
function namedExcess(
  source: unknown,
  shoulder: Band,
  expected: NonNullable<DailyVersion['freeWindow']['namedExcess']>,
) {
  const labels = z.array(z.object({ displayName: z.string().optional() })).safeParse(source).data
  const matching = labels?.flatMap((label, index) =>
    label.displayName === expected.band ? [index] : [],
  )
  const [rate] = shoulder.rates
  if (
    matching?.length !== 1 ||
    String(matching[0]) !== shoulder.path.split('/').at(-1) ||
    shoulder.rates.length !== 1 ||
    !rate ||
    rate.measureUnit !== 'KWH' ||
    rate.volume !== undefined ||
    rate.unitPrice !== expected.audPerKWh
  )
    return null
  return { band: expected.band, audPerKWh: rate.unitPrice }
}

// This evidence can displace only the historical /brand screen. The digest
// covers the full response including terms, fees and export wording. A
// positive fixed flag or an allowance review alone cannot lift that screen.
function fixedOffer(o: Observation, pin: string | undefined): DailyVersion['fixedOffer'] {
  const c = o.detail.electricityContract
  const [credit] = o.credits
  if (
    !z.tuple([z.literal('P1M')]).safeParse(c['billFrequency']).success ||
    !z.tuple([z.literal('DIRECT_DEBIT')]).safeParse(c['paymentOption']).success
  )
    throw Error('Unreviewed billing conditions')
  if (
    pin !== o.sha256 ||
    c['isFixed'] !== true ||
    c['variation'] !== 'This is a fixed tariff. You will not get access to the wholesale rate.' ||
    c['incentives'] !== undefined ||
    o.malformed ||
    o.credits.length !== 1 ||
    !credit?.flatKWh ||
    credit.payer !== 'RETAILER' ||
    credit.scheme !== 'OTHER' ||
    credit.unitPrice !== '0.00' ||
    credit.from !== undefined ||
    credit.through !== undefined
  )
    return null
  return {
    marketExposure: false,
    smartShift: false,
    retailerApp: false,
    subscription: false,
    optIn: 'required',
    listedBilling: 'P1M',
    retailerBilling: 'quarterly',
  }
}

type Profile = ReturnType<typeof dailyProfile>

function checkEligibility(
  eligibility: unknown,
  profile: Profile,
  accessReview: Reviews['accessReview'],
) {
  if (profile?.eligibility === 'reviewed-other') {
    // The revision supplies the check to display. A changed OTHER condition
    // cannot borrow that interpretation or lose an additional requirement.
    if (
      !other.safeParse(eligibility).success ||
      !accessReview ||
      accessReview.additionalRequirements.length !== 0 ||
      hash(canonical(eligibility)) !== accessReview.eligibilitySha256
    )
      throw Error('Unreviewed access conditions')
  } else {
    if (accessReview) throw Error('Unexpected access review')
    const requiresMeter = profile?.eligibility === 'existing-smart-meter'
    if (requiresMeter ? !smartMeter.safeParse(eligibility).success : eligibility !== undefined)
      throw Error('Unreviewed daily requirements or schedule')
  }
}

function separateCircuits(source: unknown, profile: Profile) {
  // Publish common dates only when every separate block agrees with the
  // reviewed bounds. Never use those dates as the general offer interval.
  const expected = profile?.controlledLoadTypes
  const dates = profile?.controlledLoadDates
  const circuits = z
    .array(
      z.object({
        rateBlockUType: z.enum(['singleRate', 'timeOfUseRates']),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }),
    )
    .default([])
    .refine(
      (blocks) =>
        !expected ||
        (blocks.length === expected.length &&
          blocks.every(
            (b, i) =>
              b.rateBlockUType === expected[i] &&
              b.startDate === dates?.from &&
              b.endDate === dates?.through,
          )),
    )
    .parse(source)
  return { controlledLoadBlocks: circuits.length, ...(dates && { controlledLoadDates: dates }) }
}

function dailyPricing(observation: Observation, profile: Profile, reviews: Reviews) {
  const detail = observation.detail
  const contract = detail.electricityContract
  const interpretation = interpret(detail)
  const screened = profile?.fixedPriceReview
  if (!screened && reviews.fixedPriceSha256 !== undefined)
    throw Error('Unexpected fixed price review')
  const { imports, exports } = interpretation
  if (screened) {
    // The fixed-price exception only addresses a brand-level hold.
    const brandHold = [imports, exports].every(
      (side) => side.basis === 'wholesale' && side.source === '/brand',
    )
    if (!brandHold) throw Error('Unreviewed daily pricing')
  } else if (imports.basis !== 'published') {
    throw Error('Unreviewed daily pricing')
  }

  const fixed = screened ? fixedOffer(observation, reviews.fixedPriceSha256) : undefined
  // The brand screen withholds executable prices. The listing can still support a physical
  // example while the pricing review is pending.
  const { bands, issues } = screened ? extract(contract, 'import') : interpretation.imports
  checkEligibility(contract['eligibility'], profile, reviews.accessReview)
  return { bands, issues, fixed, interpretation }
}

// An incomplete named excess price need not hold the quantity. This
// exception covers a missing unit on the referenced shoulder alone.
function supportedShoulder(
  schedule: NonNullable<ReturnType<typeof noonSchedule>>,
  issues: ReturnType<typeof dailyPricing>['issues'],
  rule: NonNullable<Profile>['solarSharer'],
) {
  if (!rule?.namedExcess) return !issues.length && !!schedule.shoulderPrice
  return issues.every(
    ({ reason, path }) => reason === missingUnit && path === schedule.shoulder.path,
  )
}

function reviewedSchedule(observation: Observation, profile: Profile, reviews: Reviews) {
  const { bands, issues, fixed, interpretation } = dailyPricing(observation, profile, reviews)
  const rule = profile?.solarSharer
  const contract = observation.detail.electricityContract
  const schedule = noonSchedule(contract, bands)
  const invalid = 'Unreviewed daily requirements or schedule'
  if (!schedule || interpretation.vpp.participation !== 'not-indicated') throw Error(invalid)
  const { clock } = interpretation
  if (clock !== 'LOCAL' && clock !== 'AEST') throw Error(invalid)

  if (!supportedShoulder(schedule, issues, rule)) throw Error(invalid)
  const expectedPeriod = rule?.period ?? 'P1D'
  if (bands.some((band) => band.period !== expectedPeriod)) throw Error(invalid)
  const { volume } = schedule.first
  if (rule && (volume ?? null) !== rule.listedBlockKWh) {
    const unreviewed = reviews.solarSharerSha256 !== observation.sha256
    if (!rule.retainIncompleteTier || volume !== undefined || !unreviewed) throw Error(invalid)
  }

  return {
    schedule,
    fixed,
    clock,
    listed: interpretation.freeImport[0]?.status === 'listed',
  }
}

function marketHoursHold(
  offerType: DailyVersion['offerType'],
  hours: NonNullable<Profile>['marketHours'],
  reviewed: boolean,
  incentives: unknown,
): DailyVersion['freeWindow']['hoursHold'] {
  if (offerType === 'STANDING' || hours === 'listed') return null
  if (hours && reviewed && disputedHours(hours).safeParse(incentives).success)
    return { reason: 'conflicting-hours', incentiveFrom: hours, incentiveUntil: '14:00' }
  return { reason: 'unverified-hours' }
}

function incentiveTerms(
  observation: Observation,
  profile: Profile,
  reviews: Reviews,
  offerType: DailyVersion['offerType'],
  evidence: ReturnType<typeof reviewedSchedule>,
) {
  const {
    listed,
    schedule: { first, tail },
  } = evidence
  const { scope, sha256 } = observation
  const incentiveSha256 = reviews.primaryLoadSha256 ?? reviews.conflictingHoursSha256
  const incentives = observation.detail.electricityContract['incentives']
  const reviewed =
    incentives !== undefined && hash(canonical([scope, incentives])) === incentiveSha256
  const hours = profile?.marketHours
  if (reviews.marketTermsSha256 !== undefined && hours !== 'listed')
    throw Error('Unexpected market review')
  if (reviews.conflictingHoursSha256 !== undefined && (!hours || hours === 'listed'))
    throw Error('Unexpected hours review')

  // A matching full market detail can support its own listed tier.
  // An incentive review only identifies a conflict, never a free timer.
  const completeTier = first.volume === 24 && !!tail
  const sameMarketDetail = reviews.marketTermsSha256 === sha256 && incentives === undefined
  const reviewedMarketTerms =
    hours === 'listed' ? sameMarketDetail && listed && completeTier : undefined

  const hoursHold = marketHoursHold(offerType, hours, reviewed, incentives)
  const supported = profile?.primaryLoadReview
    ? primaryLoad.safeParse(incentives).success && reviewed
    : incentives === undefined
  return { reviewedMarketTerms, hoursHold, supported }
}

type ScheduleEvidence = ReturnType<typeof reviewedSchedule>

function standingTerms(
  profile: Profile,
  evidence: ScheduleEvidence,
  reviews: Reviews,
  sha256: string,
) {
  const rule = profile?.solarSharer
  if (!rule) return {}
  const { solarSharerSha256, excessBand } = reviews
  const {
    fixed,
    listed,
    schedule: { period, shoulder, first },
  } = evidence
  const named = rule.namedExcess
  // The review covers the complete capture, including restrictions and
  // incentive wording. A stale review can never fall back to a listed split.
  const supportedPrice = profile?.fixedPriceReview ? !!fixed : listed
  const reviewedSolarSharer = solarSharerSha256 === sha256 && supportedPrice
  return {
    reviewedSolarSharer,
    ...(named && {
      namedExcess:
        reviewedSolarSharer && excessBand === named.band
          ? namedExcess(period['timeOfUseRates'], shoulder, named)
          : null,
    }),
    ...(first.volume === 24 && { listedBlockKWh: 24 as const }),
  }
}

function chargingWindow(
  profile: Profile,
  evidence: ScheduleEvidence,
  incentive: ReturnType<typeof incentiveTerms>,
  reviews: Reviews,
  sha256: string,
) {
  const rule = profile?.solarSharer
  const { listed, clock, schedule } = evidence
  const { period, first, tail } = schedule
  const { reviewedMarketTerms, hoursHold, supported } = incentive
  const listedDailyKWh = !rule && first.volume === 24 ? 24 : null
  // A listed tier supports the single-day hypothesis only when the
  // excess price, incentives, and hours all survive their own checks.
  const completeTier = listedDailyKWh !== null && !!tail && listed
  const usable = supported && !hoursHold && reviewedMarketTerms !== false
  const freeWindow: DailyVersion['freeWindow'] = {
    circuit: 'general',
    clock,
    season: {
      from: z.string().parse(period['startDate']),
      through: z.string().parse(period['endDate']),
    },
    days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    hoursHold,
    ...(reviewedMarketTerms !== undefined && { reviewedMarketTerms }),
    from: '12:00',
    until: '15:00',
    period: rule?.period ?? 'P1D',
    ...standingTerms(profile, evidence, reviews, sha256),
    firstAUDPerKWh: first.unitPrice,
    listedDailyKWh,
    excessAUDPerKWh: tail?.unitPrice ?? null,
    assumption: completeTier && usable ? 'shared-daily-house-first' : null,
  }
  return freeWindow
}

/**
 * Project a verified noon schedule and keep the evidence for its allowance
 * separate. Conflicting hours or a stale review can leave a usable timer
 * without a defensible free quantity. The separate circuit never adds room.
 */
export function dailyTerms(
  observation: Observation,
  controlledLoad: boolean,
  reviews: Reviews = {},
) {
  const { detail, scope, sha256 } = observation
  const endpoint = dailyEndpoint.parse(detail.brand)
  const offerType = z.enum(['STANDING', 'MARKET']).parse(detail['type'])
  const profile = dailyProfile(scope)
  const rule = profile?.solarSharer
  const { solarSharerSha256, excessBand } = reviews
  if (excessBand !== undefined && rule?.namedExcess?.band !== excessBand)
    throw Error('Unexpected excess band review')
  if (!rule && solarSharerSha256 !== undefined) throw Error('Unexpected Solar Sharer review')
  const contract = detail.electricityContract
  const evidence = reviewedSchedule(observation, profile, reviews)
  const { fixed } = evidence
  const incentive = incentiveTerms(observation, profile, reviews, offerType, evidence)
  const freeWindow = chargingWindow(profile, evidence, incentive, reviews, sha256)
  return {
    family: 'daily-24kWh' as const,
    ...(fixed !== undefined && { fixedOffer: fixed }),
    endpoint,
    offerType,
    controlledLoad,
    ...separateCircuits(contract['controlledLoad'], profile),
    meterTypes: z.array(z.string()).parse(contract['meterTypes']),
    freeWindow,
  }
}
