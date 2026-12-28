import { civilDay } from '../billing/clock.ts'
import { timingFor } from '../opportunities/window.ts'
import { inSeason } from '../rates.ts'
import type { DatedVersion, ChargingVersion, EvMaxVersion, TimerVersion } from './catalogue.ts'
import { dailyRevision } from './daily.ts'
import type { example, HomeRequest } from './day.ts'
import { surplusKWh } from './surplus.ts'
import { juneCharging, junePair, middayCharging } from './midday.ts'
import { solarSharerReference, solarSharerWindow, type SolarSharerTerms } from './solar-sharer.ts'

const saturday = '2027-06-12'
const sunday = '2027-06-13'
const monday = '2027-06-14'

const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
const minute = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

function localWindow(
  v: DatedVersion,
  date: string,
  w: { clock: 'LOCAL' | 'AEST'; from: string; until: string },
) {
  const timing = timingFor(date, w.clock, 'Australia/Adelaide', {
    startMinute: minute(w.from),
    endMinute: minute(w.until),
  })
  if (
    !timing ||
    Date.parse(timing.dayStart) < Date.parse(v.effectiveFrom) ||
    (v.effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(v.effectiveTo))
  )
    return null
  return { from: timing.localStart.slice(11), until: timing.localEnd.slice(11) }
}

// Resolve only on the example's local date. A listed zero or annual
// volume alone can never supply the regulated daily quantity.
function chargingWindow(v: ChargingVersion, date: string, terms: SolarSharerTerms | null) {
  const w = v.freeWindow
  const { monthDay, day } = civilDay(date)
  const timing = localWindow(v, date, w)
  if (!timing) return { date, status: 'held' as const, reason: 'revision' as const }
  if (!inSeason(w.season, monthDay) || !w.days.some((d) => d === weekdays[day - 1]))
    return { date, status: 'inapplicable' as const, reason: 'no-window' }

  const window = terms && solarSharerWindow(terms, date)
  const solarSharer =
    window && window.clock === w.clock && window.from === w.from && window.until === w.until
      ? window
      : null
  return { date, timing, solarSharer }
}

type ChargingWindow = ReturnType<typeof chargingWindow>

function splitHold(v: ChargingVersion) {
  if (v.family === 'daily-24kWh' && v.freeWindow.reviewedSolarSharer !== undefined) {
    if (v.fixedOffer === null) return 'unverified-pricing'
    if (v.freeWindow.reviewedSolarSharer) return 'regulatory-scope'
    if (v.fixedOffer) return 'unverified-allowance'
    return v.freeWindow.period === 'P1Y' ? 'unverified-reset' : 'missing-volume'
  }
  if (v.family === 'daily-24kWh' && v.freeWindow.hoursHold) return v.freeWindow.hoursHold.reason
  if (v.freeWindow.listedDailyKWh === null) return 'missing-volume'
  if (v.freeWindow.excessAUDPerKWh === null) return 'missing-excess-price'
  return 'shared-daily-tier'
}

function juneExample(
  v: ChargingVersion,
  input: HomeRequest,
  day: ChargingWindow,
  middayKW?: number,
) {
  if (!day.timing) return day
  const { date, timing, solarSharer } = day
  const w = v.freeWindow
  const { conditional, ...limits } = juneCharging(
    input,
    {
      ...timing,
      assumedDailyKWh: solarSharer?.dailyKWh ?? (w.assumption ? w.listedDailyKWh : null),
    },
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
  input: HomeRequest,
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
    return { dates, status: 'held' as const, reason: 'revision' as const }
  const rule = first.solarSharer
  const allowance =
    rule && rule.dailyKWh === second.solarSharer?.dailyKWh ? { dailyKWh: rule.dailyKWh } : null
  const { conditional, ...facts } = junePair(input, first.timing, allowance)
  return conditional && rule
    ? { dates, ...facts, status: 'indicative' as const, solarSharer: rule, ...conditional }
    : { dates, ...facts, status: 'held' as const, reason: splitHold(v) }
}

type Settings = ReturnType<typeof example>

function storedSaleHold(settings: Settings) {
  if (!settings.usableKWh) return 'no-battery'
  if (settings.storedSales === 'decline') return 'declined'
  if (settings.strategy === 'set-and-forget') return 'set-and-forget'
  if (settings.usableKWh < settings.reserveKWh + settings.efficiencyEachWay) return 'reserve'
  return null
}

// A half hour of spare AC solar after home use, independent of monthly
// production and dispatch. Storing 1 kWh needs 0.95 kWh above reserve.
function saleExample(v: EvMaxVersion, settings: Settings, date: string) {
  const timing = localWindow(v, date, v.retailer)
  if (!timing) return { date, status: 'held' as const, reason: 'revision' as const }
  const window = { date, ...timing, directAt: '16:00', storedAt: '20:30' }
  const { applies, audPerKWh, outsideAUDPerKWh } = v.retailer
  // The early hours of this AEST day depend on the previous overnight band.
  if (!applies || date <= applies.from || date > applies.through)
    return { ...window, status: 'held' as const, reason: 'retailer-applicability' as const }
  if (settings.solarKW < 2 || settings.inverterOperatingKW < 2)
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
  '2027-01-12',
  '2027-04-03',
  '2027-04-04',
  '2027-04-30',
  '2027-05-01',
  '2027-06-12',
  '2027-07-12',
  '2027-08-12',
  '2027-09-30',
  '2027-10-01',
  '2027-10-02',
  '2027-10-03',
]

function timerExample(v: TimerVersion, input: HomeRequest, date: string) {
  const { monthDay } = civilDay(date)
  const active = v.listedWindows.find((w) => inSeason(w.season, monthDay))!
  const timing = localWindow(v, date, { clock: v.listedClock, ...active })
  if (!timing) return { date, status: 'held' as const, reason: 'revision' as const }
  const hours = { ...timing, assumedDailyKWh: null }
  const month = Number(date.slice(5, 7))
  const timer = { from: '11:30', until: '14:30' }
  return {
    date,
    status: 'held' as const,
    reason: 'conflicting-hours' as const,
    hoursBasis: 'listed-only' as const,
    regionalReference: solarSharerReference('SA Power Networks', date),
    following: middayCharging(input, hours, month),
    fixed: middayCharging(input, { ...hours, timer }, month),
  }
}

export function datedResult(facts: DatedVersion, input: HomeRequest, settings: Settings) {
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
  if (facts.family === 'seasonal-timer')
    return {
      ...common,
      facts,
      exampleKind: 'timer' as const,
      checks: [
        'smart-meter',
        'network-tariff',
        'solar-sharer-opt-in',
        'solar-sharer-review',
        'fixed-aest',
        'conflicting-hours',
        'shared-free-window',
        'grid-charging',
        'overnight-rollover',
        'fees',
        ...(facts.controlledLoad ? ['controlled-load'] : []),
      ],
      datedExamples: timerDates.map((date) => timerExample(facts, input, date)),
    }
  if (facts.family === 'evmax')
    return {
      ...common,
      facts,
      exampleKind: 'surplus' as const,
      checks: [
        'smart-meter',
        'fixed-aest',
        'fees',
        'export-origin',
        'direct-solar-rights',
        'stored-solar-rights',
      ],
      directExportPermission: 'unknown',
      datedExamples: {
        january: saleExample(facts, settings, '2027-01-12'),
        june: saleExample(facts, settings, '2027-06-12'),
      },
    }

  const daily = facts.family === 'daily-24kWh' ? facts : null
  const profile = daily && dailyRevision(daily)
  const checks = profile ? [...profile.checks] : ['type-4-meter', 'network-tariff']
  const dates = daily?.controlledLoadDates
  if (dates && (dates.from > saturday || dates.through < monday))
    checks.push('controlled-load-dates')
  const reviewed = daily?.freeWindow.reviewedSolarSharer
  const terms: SolarSharerTerms | null =
    reviewed && profile?.solarSharer
      ? { distributor: 'SA Power Networks', retailerDailyKWh: profile.solarSharer.retailerDailyKWh }
      : null
  const saturdayWindow = chargingWindow(facts, saturday, terms)
  checks.push('fees', 'shared-free-window', 'grid-charging')
  if (facts.controlledLoad) checks.push('controlled-load')
  if (reviewed !== undefined) checks.push('solar-sharer-opt-in')
  if (daily?.fixedOffer === null) checks.push('fixed-price-review')
  if (reviewed === false) checks.push('solar-sharer-review')
  if (!reviewed && facts.freeWindow.listedDailyKWh === null) {
    if (facts.freeWindow.period === 'P1Y') checks.push('unverified-reset')
    if (daily?.freeWindow.listedBlockKWh === undefined) checks.push('missing-volume')
  }
  if (facts.freeWindow.excessAUDPerKWh === null && !daily?.freeWindow.namedExcess)
    checks.push('missing-excess-price')
  return {
    ...common,
    facts,
    exampleKind: 'charging' as const,
    checks,
    ...(reviewed !== undefined && {
      consecutiveDays: consecutiveDays(
        facts,
        input,
        saturdayWindow,
        chargingWindow(facts, sunday, terms),
      ),
    }),
    datedExamples: {
      monday: juneExample(facts, input, chargingWindow(facts, monday, terms)),
      saturday: juneExample(facts, input, saturdayWindow),
      lightSaturday: juneExample(facts, input, saturdayWindow, 1),
    },
  }
}
