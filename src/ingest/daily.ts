import { z } from 'zod'
import { dailyEndpoint, type DailyVersion } from '../home/catalogue.ts'
import { dailyProfile } from '../home/daily.ts'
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

export function dailyTerms(
  observation: Observation,
  controlledLoad: boolean,
  reviews: Reviews = {},
) {
  const { detail: d, scope, sha256 } = observation
  const endpoint = dailyEndpoint.parse(d.brand)
  const offerType = z.enum(['STANDING', 'MARKET']).parse(d['type'])
  const profile = dailyProfile(scope)
  const rule = profile?.solarSharer
  const { accessReview, solarSharerSha256, excessBand } = reviews
  const incentiveSha256 = reviews.primaryLoadSha256 ?? reviews.conflictingHoursSha256
  if (excessBand !== undefined && rule?.namedExcess?.band !== excessBand)
    throw Error('Unexpected excess band review')
  if (!rule && solarSharerSha256 !== undefined) throw Error('Unexpected Solar Sharer review')
  const c = d.electricityContract
  const i = interpret(d)
  const screened = profile?.fixedPriceReview
  if (!screened && reviews.fixedPriceSha256 !== undefined)
    throw Error('Unexpected fixed price review')
  if (
    screened
      ? [i.imports, i.exports].some((p) => p.basis !== 'wholesale' || p.source !== '/brand')
      : i.imports.basis !== 'published'
  )
    throw Error('Unreviewed daily pricing')
  const fixed = screened ? fixedOffer(observation, reviews.fixedPriceSha256) : undefined
  // Recover the listed schedule even on a hold, without publishing a split.
  const { bands, issues } = screened ? extract(c, 'import') : i.imports
  checkEligibility(c['eligibility'], profile, accessReview)
  const schedule = noonSchedule(c, bands)
  const named = rule?.namedExcess
  const missingUnreviewedVolume =
    rule?.retainIncompleteTier &&
    schedule?.first.volume === undefined &&
    solarSharerSha256 !== sha256
  if (
    !schedule ||
    i.vpp.participation !== 'not-indicated' ||
    (i.clock !== 'LOCAL' && i.clock !== 'AEST') ||
    // An incomplete named excess price need not hold the quantity.
    issues.some(
      (issue) => !named || issue.path !== schedule.shoulder.path || issue.reason !== missingUnit,
    ) ||
    (!named && !schedule.shoulderPrice) ||
    bands.some((b) => b.period !== (rule?.period ?? 'P1D')) ||
    (rule && !missingUnreviewedVolume && (schedule.first.volume ?? null) !== rule.listedBlockKWh)
  )
    throw Error('Unreviewed daily requirements or schedule')
  const { period, first, tail, shoulder } = schedule

  const incentives = c['incentives']
  const reviewed =
    incentives !== undefined && hash(canonical([scope, incentives])) === incentiveSha256
  const listed = i.freeImport[0]?.status === 'listed'
  const hours = profile?.marketHours
  if (reviews.marketTermsSha256 !== undefined && hours !== 'listed')
    throw Error('Unexpected market review')
  if (reviews.conflictingHoursSha256 !== undefined && (!hours || hours === 'listed'))
    throw Error('Unexpected hours review')

  // A matching full market detail can support its own listed tier.
  // An incentive review only identifies a conflict, never a free timer.
  const reviewedMarketTerms =
    hours === 'listed'
      ? reviews.marketTermsSha256 === sha256 &&
        listed &&
        incentives === undefined &&
        first.volume === 24 &&
        !!tail
      : undefined
  const hoursHold: DailyVersion['freeWindow']['hoursHold'] =
    offerType === 'STANDING' || hours === 'listed'
      ? null
      : hours && reviewed && disputedHours(hours).safeParse(incentives).success
        ? { reason: 'conflicting-hours', incentiveFrom: hours, incentiveUntil: '14:00' }
        : { reason: 'unverified-hours' }
  const supported = profile?.primaryLoadReview
    ? primaryLoad.safeParse(incentives).success && reviewed
    : incentives === undefined
  const listedDailyKWh = !rule && first.volume === 24 ? 24 : null
  // The review covers the complete capture, including restrictions and
  // incentive wording. A stale review can never fall back to a listed split.
  const reviewedSolarSharer = solarSharerSha256 === sha256 && (screened ? !!fixed : listed)
  const freeWindow: DailyVersion['freeWindow'] = {
    circuit: 'general',
    clock: i.clock,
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
    ...(rule && {
      reviewedSolarSharer,
      ...(named && {
        namedExcess:
          reviewedSolarSharer && excessBand === named.band
            ? namedExcess(period['timeOfUseRates'], shoulder, named)
            : null,
      }),
      ...(first.volume === 24 && { listedBlockKWh: 24 as const }),
    }),
    firstAUDPerKWh: first.unitPrice,
    listedDailyKWh,
    excessAUDPerKWh: tail?.unitPrice ?? null,
    assumption:
      listedDailyKWh && tail && listed && supported && !hoursHold && reviewedMarketTerms !== false
        ? 'shared-daily-house-first'
        : null,
  }
  return {
    family: 'daily-24kWh' as const,
    ...(fixed !== undefined && { fixedOffer: fixed }),
    endpoint,
    offerType,
    controlledLoad,
    ...separateCircuits(c['controlledLoad'], profile),
    meterTypes: z.array(z.string()).parse(c['meterTypes']),
    freeWindow,
  }
}
