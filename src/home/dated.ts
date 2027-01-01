import { civilDay, weekdays } from '../billing/clock.ts'
import { localWindow } from './calendar.ts'
import { inSeason } from '../rates.ts'
import type { DatedVersion, ChargingVersion, SurplusVersion, TimerVersion } from './terms.ts'
import type { DailyRevision } from './daily.ts'
import type { Settings } from './day.ts'
import { flowSaleAccess, flowSaleExample } from './flow-sale.ts'
import { linkedChecks, linkedExample } from './linked.ts'
import { salePowerKW, storedSaleHold, surplusKWh } from './surplus.ts'
import { chargingDay, chargingPair } from './midday.ts'
import { solarSharerReference, solarSharerWindow, type SolarSharerTerms } from './solar-sharer.ts'

// A summer comparison and three consecutive winter dates distinguish
// weekend access, rollover, and Monday availability (audit/sapn/charging.md).
const january = '2027-01-12'
const saturday = '2027-06-12'
const sunday = '2027-06-13'
const monday = '2027-06-14'

const revisionHold = { status: 'held', reason: 'revision' } as const

// Only a dated entitlement can supply the regulated daily quantity. A listed zero or an
// annual volume alone is insufficient.
type ChargingRule = { terms: SolarSharerTerms; localClockReview: boolean }

function chargingWindow(v: ChargingVersion, date: string, rule: ChargingRule | null) {
  const w = v.freeWindow
  const { monthDay, day } = civilDay(date)
  // A clock discrepancy needs its own review. Check the whole day on the
  // effective clock, keeping the original clock in the catalogue facts.
  const window = rule && solarSharerWindow(rule.terms, date)
  const solarSharer =
    window &&
    (window.clock === w.clock || rule.localClockReview) &&
    window.from === w.from &&
    window.until === w.until
      ? window
      : null
  const timing = localWindow(v, date, solarSharer ?? w)
  if (!timing) return { date, ...revisionHold }
  if (!inSeason(w.season, monthDay) || !w.days.some((d) => d === weekdays[day - 1]))
    return { date, status: 'inapplicable' as const, reason: 'no-window' }

  return { date, timing, solarSharer }
}

type ChargingWindow = ReturnType<typeof chargingWindow>

function allowanceChecks(facts: ChargingVersion) {
  const daily = facts.family === 'daily-24kWh' ? facts : null
  const reviewed = daily?.freeWindow.reviewedSolarSharer
  const checks: string[] = []
  if (reviewed !== undefined) checks.push('solar-sharer-opt-in')
  if (daily?.fixedOffer === null) checks.push('fixed-price-review')
  if (daily?.freeWindow.reviewedMarketTerms === false) checks.push('market-terms-review')
  if (reviewed === false) checks.push('solar-sharer-review')
  if (!reviewed && facts.freeWindow.listedDailyKWh === null) {
    if (facts.freeWindow.period === 'P1Y') checks.push('unverified-reset')
    if (daily?.freeWindow.listedBlockKWh === undefined) checks.push('missing-volume')
  }
  if (facts.freeWindow.excessAUDPerKWh === null && !daily?.freeWindow.namedExcess)
    checks.push('missing-excess-price')
  return checks
}

// Report missing terms independently of the reason a split is held.
// A reviewed allowance can still lack an excess price.
function chargingConditions(facts: ChargingVersion, profile: DailyRevision | undefined) {
  const daily = facts.family === 'daily-24kWh' ? facts : null
  const checks = profile ? [...profile.checks] : ['type-4-meter', 'network-tariff']
  const dates = daily?.controlledLoadDates
  if (dates && (dates.from > saturday || dates.through < monday))
    checks.push('controlled-load-dates')
  const reviewed = daily?.freeWindow.reviewedSolarSharer
  const rule: ChargingRule | null =
    reviewed && profile?.solarSharer
      ? {
          terms: {
            distributor: 'SA Power Networks',
            retailerDailyKWh: profile.solarSharer.retailerDailyKWh,
            billingPeriodAverageKWhPerDay: profile.solarSharer.billingPeriodAverageKWhPerDay,
            retailerBatteryCharging: profile.solarSharer.retailerBatteryCharging,
          },
          localClockReview: !!profile.solarSharer.localClockReview,
        }
      : null
  checks.push('fees', 'shared-free-window', 'grid-charging')
  if (facts.controlledLoad) checks.push('controlled-load')
  checks.push(...allowanceChecks(facts))
  return { checks, rule, compareDays: reviewed !== undefined }
}

function splitHold(v: ChargingVersion) {
  if (v.family === 'daily-24kWh') {
    const window = v.freeWindow
    // Standing checks take precedence over the generic market checks.
    if (window.reviewedSolarSharer !== undefined) {
      if (v.fixedOffer === null) return 'unverified-pricing'
      if (window.reviewedSolarSharer) return 'regulatory-scope'
      if (window.clock === 'AEST') return 'unverified-hours'
      if (window.period === 'P1Y') return 'unverified-reset'
      if (window.listedBlockKWh === undefined) return 'missing-volume'
      return 'unverified-allowance'
    }
    if (window.hoursHold) return window.hoursHold.reason
  }

  if (v.freeWindow.listedDailyKWh === null) return 'missing-volume'
  if (v.freeWindow.excessAUDPerKWh === null) return 'missing-excess-price'
  if (v.family === 'daily-24kWh' && v.freeWindow.reviewedMarketTerms === false)
    return 'unverified-market-terms'
  return 'shared-daily-tier'
}

function juneExample(
  v: ChargingVersion,
  settings: Settings,
  day: ChargingWindow,
  middayKW?: number,
) {
  if (!day.timing) return day
  const { date, timing, solarSharer } = day
  const w = v.freeWindow
  const { conditional, ...limits } = chargingDay(
    settings,
    {
      ...timing,
      assumedDailyKWh: solarSharer?.dailyKWh ?? (w.assumption ? w.listedDailyKWh : null),
    },
    6,
    middayKW,
  )
  if (!conditional)
    return {
      date,
      ...limits,
      status: 'held' as const,
      reason: splitHold(v),
      hoursBasis: 'listed-only' as const,
    }
  return {
    date,
    ...limits,
    status: 'indicative' as const,
    assumption: solarSharer ? 'shared-daily-house-first' : w.assumption,
    ...(solarSharer && { solarSharer }),
    ...conditional,
  }
}

// Repeat the same home profile only when both complete days share one
// reviewed local window. Never roll an annual balance into the next day.
function consecutiveDays(
  v: ChargingVersion,
  settings: Settings,
  first: ChargingWindow,
  second: ChargingWindow,
) {
  const dates = [first.date, second.date]
  if (
    !first.timing ||
    !second.timing ||
    first.timing.from !== second.timing.from ||
    first.timing.until !== second.timing.until
  )
    return { dates, ...revisionHold }
  const rule = first.solarSharer
  const allowance =
    rule && rule.dailyKWh === second.solarSharer?.dailyKWh ? { dailyKWh: rule.dailyKWh } : null
  const { conditional, ...facts } = chargingPair(settings, first.timing, allowance)
  return conditional && rule
    ? { dates, ...facts, status: 'indicative' as const, solarSharer: rule, ...conditional }
    : { dates, ...facts, status: 'held' as const, reason: splitHold(v) }
}

// The example assumes one spare AC kWh over half an hour. The 2 kW power check and the 0.95
// kWh of storage room follow from that assumption.
function saleExample(v: SurplusVersion, settings: Settings, date: string) {
  const timing = localWindow(v, date, v.retailer)
  if (!timing) return { date, ...revisionHold }
  const window = { date, ...timing, directAt: '16:00', storedAt: '20:30' }
  const { applies, audPerKWh, outsideAUDPerKWh } = v.retailer
  // The early hours of this AEST day depend on the previous overnight band.
  if (applies !== 'revision' && (!applies || date <= applies.from || date > applies.through))
    return { ...window, status: 'held' as const, reason: 'retailer-applicability' as const }
  if (settings.solarKW < salePowerKW || settings.inverterOperatingKW < salePowerKW)
    return {
      ...window,
      status: 'inapplicable' as const,
      reason: settings.solarKW ? 'power-limit' : 'no-solar',
    }

  const storedHold = storedSaleHold(settings)
  // Both sample slots lie entirely on one side of a half-hour boundary.
  const rate = (time: string) =>
    timing.from <= time && time < timing.until ? audPerKWh : outsideAUDPerKWh
  const later = rate(window.storedAt)
  const sale = surplusKWh(
    rate(window.directAt),
    storedHold || later === null ? null : { sampleAUDPerKWh: later },
  )
  return {
    ...window,
    ...(sale.directCreditAUD === null && sale.storedCreditAUD === null
      ? { status: 'held' as const, reason: 'rate' as const }
      : { status: 'indicative' as const }),
    assumption: 'spare-solar-after-use-and-reserve',
    directKWh: sale.directKWh,
    directCreditAUD: sale.directCreditAUD,
    storedExportKWh: storedHold ? null : sale.storedExportKWh,
    storedCreditAUD: sale.storedCreditAUD,
    shiftGainAUD: sale.shiftGainAUD,
    directHold: sale.directCreditAUD === null ? 'rate' : null,
    storedHold: storedHold ?? (later === null ? 'rate' : null),
  }
}

// Isolate the Adelaide clock changes from the AEST tariff boundaries.
// Independent days, holding the load constant and varying the solar profile.
const timerDates = [
  january,
  '2027-04-03',
  '2027-04-04',
  '2027-04-30',
  '2027-05-01',
  saturday,
  '2027-07-12',
  '2027-08-12',
  '2027-09-30',
  '2027-10-01',
  '2027-10-02',
  '2027-10-03',
]

function timerExample(v: TimerVersion, settings: Settings, date: string) {
  const { monthDay } = civilDay(date)
  const active = v.listedWindows.find((w) => inSeason(w.season, monthDay))!
  const timing = localWindow(v, date, { clock: v.listedClock, ...active })
  if (!timing) return { date, ...revisionHold }
  const hours = { ...timing, assumedDailyKWh: null }
  const month = Number(date.slice(5, 7))
  const timer = { from: '11:30', until: '14:30' }
  return {
    date,
    status: 'held' as const,
    reason: 'conflicting-hours' as const,
    hoursBasis: 'listed-only' as const,
    regionalReference: solarSharerReference('SA Power Networks', date),
    following: chargingDay(settings, hours, month),
    fixed: chargingDay(settings, { ...hours, timer }, month),
  }
}

function timerChecks(facts: TimerVersion) {
  return [
    'smart-meter',
    'network-tariff',
    'solar-sharer-opt-in',
    'solar-sharer-review',
    'fixed-aest',
    'conflicting-hours',
    'shared-free-window',
    'grid-charging',
    'overnight-rollover',
    ...(facts.homeBusinessOnly ? ['home-business-only', 'residential-account'] : []),
    'fees',
    ...(facts.controlledLoad ? ['controlled-load'] : []),
  ]
}

/**
 * Compare actions only on the named example dates. A physical limit can
 * remain useful even when the price, allowance or permission is unresolved.
 */
export function datedResult(
  facts: DatedVersion,
  settings: Settings,
  profile: DailyRevision | undefined,
) {
  const held = () => ({ status: 'held' as const, reasons: ['dated-window-only'] })
  const common = {
    eligibility: 'needs-confirmation',
    exclusions: [],
    gridPermission: 'unknown',
    storedExportPermission: 'unknown',
    summer: { netAUD: held() },
    winter: { netAUD: held() },
    annualAUD: held(),
  }
  if (facts.family === 'flow-sale') {
    const access = flowSaleAccess(facts, settings)
    const sample = (date: string) =>
      flowSaleExample(facts, settings, date, access.exclusions.length > 0)
    return {
      ...common,
      ...access,
      facts,
      exampleKind: 'tiered-sale' as const,
      directExportPermission: 'unknown',
      datedExamples: { january: sample(january), june: sample(saturday) },
    }
  }
  if (facts.family === 'linked-sale')
    return {
      ...common,
      facts,
      exampleKind: 'linked-sale' as const,
      checks: linkedChecks(facts, settings),
      directExportPermission: 'unknown',
      datedExamples: { june: linkedExample(facts, settings, saturday) },
    }
  if (facts.family === 'seasonal-timer')
    return {
      ...common,
      facts,
      exampleKind: 'timer' as const,
      checks: timerChecks(facts),
      datedExamples: timerDates.map((date) => timerExample(facts, settings, date)),
    }
  if (facts.family === 'evmax' || facts.family === 'easyev')
    return {
      ...common,
      facts,
      exampleKind: 'surplus' as const,
      checks: [
        ...(facts.family === 'easyev'
          ? [
              ...facts.requires,
              'outside-hours-gap',
              ...(facts.controlledLoad ? ['controlled-load'] : []),
            ]
          : ['smart-meter', 'fixed-aest']),
        'fees',
        'export-origin',
        'direct-solar-rights',
        'stored-solar-rights',
      ],
      directExportPermission: 'unknown',
      datedExamples: {
        january: saleExample(facts, settings, january),
        june: saleExample(facts, settings, saturday),
      },
    }

  const { checks, rule, compareDays } = chargingConditions(facts, profile)
  const saturdayWindow = chargingWindow(facts, saturday, rule)
  return {
    ...common,
    facts,
    exampleKind: 'charging' as const,
    checks,
    ...(compareDays && {
      consecutiveDays: consecutiveDays(
        facts,
        settings,
        saturdayWindow,
        chargingWindow(facts, sunday, rule),
      ),
    }),
    datedExamples: {
      monday: juneExample(facts, settings, chargingWindow(facts, monday, rule)),
      saturday: juneExample(facts, settings, saturdayWindow),
      lightSaturday: juneExample(facts, settings, saturdayWindow, 1),
    },
  }
}
