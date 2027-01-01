import type { ZeroheroTerms } from '../home/catalogue.ts'
import { zero } from '../interpret/bands.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import type { Detail } from './source.ts'
import { daily, globirdImports, requiresSystems, timed } from './windows.ts'

type Contract = Detail['electricityContract']
// Adelaide ZEROHERO only. The manual VPP finding separately binds
// these IDs to exact July revisions in interpret/participation-reviews.ts.
// See audit/sapn/README.md for the daily and 28-day conflict.
const generalId = 'GLO1127666MRE2@EME'
const separateCircuitId = 'GLO1127667MRE2@EME'

const feedBands = timed('P1Y')

function imports(c: Contract, i: Interpretation): Pick<ZeroheroTerms, 'purchases' | 'noonWindow'> {
  const rates = globirdImports(c, i, '12:00')
  if (!rates) return { purchases: null, noonWindow: null }
  return {
    purchases: rates.purchases,
    noonWindow: {
      from: '12:00',
      until: '15:00',
      listedDailyKWh: rates.volume === 50 ? 50 : null,
      excessAUDPerKWh: rates.excessAUDPerKWh,
      conflictingPeriodDays: 28,
    },
  }
}

// The P1Y label describes the feed-in bands. It cannot establish when the incentive resets.
// An ambiguous schedule could affect both prices.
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

/**
 * Require the reviewed equipment and VPP classification. Keep the low-import reward and
 * inclusive export incentive separate from base prices to avoid counting a benefit twice.
 */
export function zeroheroTerms(d: Detail, controlledLoad: boolean): ZeroheroTerms {
  const c = d.electricityContract
  const i = interpret(d)
  const id = controlledLoad ? separateCircuitId : generalId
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
