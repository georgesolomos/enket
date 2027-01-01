import { z } from 'zod'
import { solarMaxPurchases, type SolarMaxTerms } from '../home/catalogue.ts'
import { interpret, type Interpretation } from '../interpret/rules.ts'
import type { Detail } from './source.ts'
import { daily, singleRate, matchTiers, timed, type EveningOrder } from './windows.ts'

// CovaU SolarMax in audit/sapn/README.md. This Adelaide revision
// alone supports the clock sensitivity, 50 kWh purchase allowance,
// and first 30 kWh of evening exports. A missing tier stays unknown.
const solarMax = {
  planId: 'COV1117616MRE3@EME',
  lastUpdated: '2026-09-30T14:05:31.090Z',
  dailyKWh: 50,
  eveningKWh: 30,
} as const
const meterTypes = z.tuple([z.literal('Type 4'), z.literal('Type 4a')])
const eligibility = z.tuple([z.object({ type: z.literal('EXISTING_SMART_METER') })])

function purchases(i: Interpretation) {
  const { bands, issues, basis } = i.imports
  if (
    basis !== 'published' ||
    issues.length ||
    bands.length !== 4 ||
    bands.some((b) => b.startDate !== '01-01' || b.endDate !== '12-31' || b.period !== 'P1D')
  )
    return null
  const midday = bands.find((b) => daily(b.windows, '11:00-13:59'))?.rates
  if (midday?.length !== 2 || midday[1]!.volume !== undefined) return null
  const rates = solarMaxPurchases.safeParse({
    peak: singleRate(bands, '15:00-20:59'),
    shoulder: singleRate(bands, '06:00-10:59', '14:00-14:59', '21:00-23:59'),
    midnightTo6: singleRate(bands, '00:00-05:59'),
    midday: midday[0]!.unitPrice,
    unit: 'KWH',
  }).data
  if (!rates || midday[1]!.unitPrice !== rates.shoulder) return null
  return {
    purchases: rates,
    freeWindow: {
      from: '11:00' as const,
      until: '14:00' as const,
      listedDailyKWh: midday[0]!.volume === solarMax.dailyKWh ? solarMax.dailyKWh : null,
      excessAUDPerKWh: midday[1]!.unitPrice,
    },
  }
}

const entries = z.array(
  timed('P1D', solarMax.eveningKWh).element.extend({
    startDate: z.iso.date(),
    endDate: z.iso.date(),
  }),
)

// Keep a direct credit independent of the interpretation of the two
// coincident prices. Never repeat the absolute sale dates as seasons.
function feed(raw: unknown, order: EveningOrder): SolarMaxTerms['retailer'] {
  const result: SolarMaxTerms['retailer'] = {
    basis: 'timed',
    applies: null,
    outsideAUDPerKWh: null,
    evening: null,
  }
  const list = entries.safeParse(raw).data
  if (!list?.length) return result
  const { startDate: from, endDate: through } = list[0]!
  if (from > through || list.some((e) => e.startDate !== from || e.endDate !== through))
    return result
  const tiers = matchTiers(list, solarMax.eveningKWh, '18:00-20:59', '21:00-17:59')
  if (!tiers) return result
  result.applies = { from, through }
  result.outsideAUDPerKWh = tiers.outside?.audPerKWh ?? null
  if (tiers.evening) {
    const { first, tail } = tiers.evening
    result.evening = {
      from: '18:00',
      until: '21:00',
      firstKWh: solarMax.eveningKWh,
      firstAUDPerKWh: first.unitPrice ?? null,
      tailAUDPerKWh: tail.unitPrice ?? null,
      dailyOrder: order,
    }
  }
  return result
}

/**
 * Preserve the listed AEST schedule while clock precedence remains unresolved. Keep dated
 * feed-in credits separate from the repeating import season.
 */
export function solarMaxTerms(d: Detail, order: EveningOrder): SolarMaxTerms {
  const c = d.electricityContract
  const i = interpret(d)
  if (
    d.planId !== solarMax.planId ||
    d.lastUpdated !== solarMax.lastUpdated ||
    !meterTypes.safeParse(c['meterTypes']).success ||
    !eligibility.safeParse(c['eligibility']).success ||
    i.vpp.participation !== 'not-indicated' ||
    i.clock !== 'AEST' ||
    c.tariffPeriod.some((p) => p['timeZone'] !== undefined)
  )
    throw Error('Unreviewed SolarMax revision, clock or requirements')
  const period = c.tariffPeriod[0]!
  const rates =
    c.tariffPeriod.length === 1 &&
    period['demandCharges'] === undefined &&
    period['singleRate'] === undefined
      ? purchases(i)
      : null
  return {
    family: 'solarmax',
    controlledLoad: false,
    fairUseExampleKWh: null,
    government: [],
    listedClock: 'AEST',
    clockPrecedence: 'unresolved',
    purchases: rates?.purchases ?? null,
    freeWindow: rates?.freeWindow ?? null,
    retailer: feed(i.exports.basis === 'published' ? c['solarFeedInTariff'] : null, order),
  }
}
