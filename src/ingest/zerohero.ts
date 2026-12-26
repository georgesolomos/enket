import type { ZeroheroTerms } from '../home/catalogue.ts'
import { zero } from '../interpret/bands.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import type { Detail } from './source.ts'
import { daily, requiresSystems, timed } from './windows.ts'

type Contract = Detail['electricityContract']
const feedBands = timed('P1Y')

function imports(c: Contract, i: Interpretation): Pick<ZeroheroTerms, 'purchases' | 'noonWindow'> {
  const held = { purchases: null, noonWindow: null }
  const { bands, issues, basis } = i.imports
  if (
    basis !== 'published' ||
    i.clock !== 'LOCAL' ||
    c.tariffPeriod.length !== 1 ||
    issues.length ||
    bands.length !== 3 ||
    bands.some((b) => b.period !== 'P1D' || b.startDate !== '07-01' || b.endDate !== '06-30')
  )
    return held
  const peak = bands.find((b) => daily(b.windows, '16:00-22:59'))?.rates
  const shoulder = bands.find((b) =>
    daily(b.windows, '00:00-11:59', '15:00-15:59', '23:00-23:59'),
  )?.rates
  const midday = bands.find((b) => daily(b.windows, '12:00-14:59'))?.rates
  if (
    !peak ||
    !shoulder ||
    !midday ||
    [peak, shoulder].some(
      (r) => r.length !== 1 || r[0]!.volume !== undefined || Number(r[0]!.unitPrice) <= 0,
    ) ||
    midday.length !== 2 ||
    !zero(midday[0]!.unitPrice) ||
    midday[1]!.volume !== undefined ||
    Number(midday[1]!.unitPrice) <= 0
  )
    return held
  return {
    purchases: {
      peak: peak[0]!.unitPrice,
      midnightTo6: shoulder[0]!.unitPrice,
      shoulder: shoulder[0]!.unitPrice,
      midday: midday[0]!.unitPrice,
      unit: 'KWH',
    },
    noonWindow: {
      from: '12:00',
      until: '15:00',
      listedDailyKWh: midday[0]!.volume === 50 ? 50 : null,
      excessAUDPerKWh: midday[1]!.unitPrice,
      conflictingPeriodDays: 28,
    },
  }
}

// P1Y is the period on both feed-in bands, not the incentive reset.
// Preserve missing prices individually, but reject ambiguous schedules.
function feed(c: Contract, i: Interpretation) {
  const held = { outside: null, base: null }
  if (i.clock !== 'LOCAL' || i.exports.basis !== 'published') return held
  const blocks = feedBands
    .safeParse(c['solarFeedInTariff'])
    .data?.map((s) => s.timeVaryingTariffs[0])
  if (!blocks || blocks.length !== 2 || blocks.some((b) => b.rates[0].volume !== undefined))
    return held
  const outside = blocks.find((b) => daily(b.timeVariations, '23:00-15:59'))
  const base = blocks.find((b) => daily(b.timeVariations, '16:00-22:59'))
  if (!base || !outside) return held
  const rate = outside.rates[0].unitPrice
  return { outside: rate && zero(rate) ? rate : null, base: base.rates[0].unitPrice ?? null }
}

// Only the reviewed example clauses. Neither the annual equivalent in
// discounts nor VPP event income enters the repeated-day calculation.
function benefits(i: Interpretation) {
  const terms = i.unverifiedTerms.filter((t) =>
    /^\/electricityContract\/incentives\/\d+\/description$/.test(t.path),
  )
  const [reward, anotherReward] = terms.filter((t) => t.kind === 'low-import')
  const [sale, anotherSale] = terms.filter((t) => t.kind === 'inclusive-export')
  const hours = { from: '18:00', until: '21:00' } as const
  const lowImport =
    !anotherReward &&
    reward?.fromLocal === '6pm' &&
    reward.toLocal === '9pm' &&
    reward.audPerDay === '1' &&
    reward.maxKWhPerHour === '0.03'
      ? ({ ...hours, audPerDay: '1', maxKWhPerHour: '0.03' } as const)
      : null
  const inclusive =
    !anotherSale &&
    sale?.fromLocal === '6pm' &&
    sale.toLocal === '9pm' &&
    sale.dailyKWh === '15' &&
    sale.centsPerKWh === '10'
      ? ({ ...hours, firstKWh: 15, audPerKWh: '0.10' } as const)
      : null
  return { lowImport, inclusive }
}

export function zeroheroTerms(d: Detail, controlledLoad: boolean): ZeroheroTerms {
  const c = d.electricityContract
  const i = interpret(d)
  const id = controlledLoad ? 'GLO1127667MRE2@EME' : 'GLO1127666MRE2@EME'
  if (d.planId !== id || i.vpp.basis !== 'manual' || !requiresSystems(c))
    throw Error('Unreviewed ZEROHERO product or equipment')
  const { outside, base } = feed(c, i)
  const { lowImport, inclusive } = benefits(i)
  return {
    family: 'zerohero',
    controlledLoad,
    requires: ['solar', 'battery', 'smart-meter'],
    vpp: {
      participation: i.vpp.participation,
      signUpCheckbox: 'required',
      connection: 'separate-inverter-details',
      selfScheduling: true,
      eventCredit: 'excluded',
    },
    fairUseExampleKWh: null,
    government: [],
    ...imports(c, i),
    retailer: {
      basis: 'timed',
      outsideAUDPerKWh: outside,
      base: { from: '16:00', until: '23:00', audPerKWh: base },
      inclusive,
    },
    lowImport,
  }
}
