import { timedPurchases } from '../../src/ingest/timed.ts'
import { missingUnit } from '../../src/interpret/bands.ts'
import { normalise } from '../../src/offer.ts'
import type { Detail } from '../../src/ingest/source.ts'
import { assessEligibility } from '../../src/eligibility.ts'
import { assumptions, request } from '../../src/national/request.ts'
import type { Site } from '../../src/national/regions.ts'

export const homes = [
  { solar: true, battery: true },
  { solar: false, battery: true },
  { solar: true, battery: false },
  { solar: false, battery: false },
]

// Only a purchase-shape probe. A mapped week cannot establish access, tax,
// credits, an end date, or a reviewed national row.
function purchases(detail: Detail) {
  const c = detail.electricityContract
  if (c.tariffPeriod.every((t) => t.rateBlockUType === 'singleRate')) return 'single'
  try {
    timedPurchases(c)
    return 'timed'
  } catch {
    return 'unsupported'
  }
}

export function classify(detail: Detail) {
  const offer = normalise(detail)
  const p = offer.interpretation
  const c = detail.electricityContract
  const demand = p.effort.some((e) => e.kind === 'demand')
  const controlled = c['controlledLoad'] !== undefined
  const units = p.imports.issues.some((issue) => issue.reason === missingUnit)
  const market = ['wholesale', 'adjusted'].includes(p.imports.basis)
  const tiers = offer.blockers.some((b) => b.affects === 'imports' && b.code === 'tier')
  const shape = purchases(detail)
  const flags = {
    demand,
    controlled,
    units,
    market,
    tiers,
    blocked: p.imports.basis !== 'published' || offer.blockers.some((b) => b.affects === 'imports'),
    credit:
      p.exports.basis !== 'published' ||
      offer.blockers.some((b) => b.affects === 'exports' && b.code !== 'feed-in-entitlement'),
    free: p.freeImport.length > 0,
    sales: p.timedExport.length > 0,
    vpp: p.vpp.participation !== 'not-indicated',
  }
  return { offer, shape, flags }
}

// The earlier eligibility reader needs a full profile. Supply only the national
// defaults for installed equipment. Plan checks use presence, never consent.
export function exclusions(
  offer: ReturnType<typeof normalise>,
  site: Site,
  distributor: string,
  at: string,
) {
  return homes.map((home) => {
    const q = request.parse({ at, home: { postcode: site.postcode, ...home } })
    const s = assumptions(q, site)
    const profile = {
      format: 'enket.profile',
      version: 1,
      priorities: [],
      site: {
        postcode: site.postcode,
        distributor,
        timeZone: site.zone,
        exportLimitW: null,
        solarPeakW: s.solarKW * 1000,
      },
      battery: home.battery
        ? {
            usableWh: s.usableKWh * 1000,
            reserveWh: s.reserveKWh * 1000,
            maxChargeW: s.inverterKW * 1000,
            maxDischargeW: s.inverterKW * 1000,
            chargeEfficiency: s.efficiencyEachWay,
            dischargeEfficiency: s.efficiencyEachWay,
            gridChargingEnabled: false,
            exportEnabled: false,
          }
        : null,
    }
    const { plan } = assessEligibility(offer, profile, at)
    return plan.reasons.filter((r) => r.status === 'ineligible').map((r) => r.code)
  })
}

// A secondary review queue. These signals prioritise source checks without
// converting an unresolved unit or tariff into a price.
export function queueFor({ shape, flags }: ReturnType<typeof classify>) {
  if (flags.controlled) return 'circuit'
  if (flags.demand) return 'demand'
  if (flags.market) return 'variable'
  if (flags.units) return 'unit'
  if (flags.tiers) return 'tier'
  if (shape === 'unsupported' || flags.blocked) return 'other'
  return shape
}
