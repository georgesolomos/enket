import { z } from 'zod'
import type { Band } from '../interpret/bands.ts'
import type { Interpretation } from '../interpret/rules.ts'
import type { Blocker, NormalisedOffer } from '../offer.ts'
import type { screenOffer } from '../opportunities/screen.ts'

/**
 * Keep the reason and revision-relative evidence path while excluding raw contract fields
 * and review notes from the comparison.
 */
export function hold({ affects, path, reason, code }: Blocker) {
  return { affects, path, code: code ?? 'review', reason }
}

const absoluteDate = z.iso.date()

// Feed-in entries can have absolute application dates. Never turn an
// expired year into a recurring season or discard it as malformed.
function season(
  b: { startDate?: string | null | undefined; endDate?: string | null | undefined },
  feedIn = false,
) {
  function boundary(value: string | null | undefined) {
    if (value == null) return null
    if (/^\d\d-\d\d$/.test(value) || (feedIn && absoluteDate.safeParse(value).success)) return value
    return 'invalid'
  }
  return { startDate: boundary(b.startDate), endDate: boundary(b.endDate) }
}

// The archive includes the literal "day". Preserve it without inferring
// how the allowance resets. Never pass arbitrary text in a period field.
function period(value: string | undefined) {
  if (value === undefined) return null
  if (value === 'day' || /^P(?=\d)(?:\d+Y)?(?:\d+M)?(?:\d+W)?(?:\d+D)?$/.test(value)) return value
  return 'unrecognised'
}

function windowTerms(b: Band | Interpretation['freeImport'][number], feedIn = false) {
  return {
    path: b.path,
    ...season(b, feedIn),
    period: period(b.period),
    windows: b.windows,
  }
}

function prices({ basis, source, bands }: Interpretation['imports'], feedIn = false) {
  return {
    basis,
    source,
    bands: bands.map((b) => ({
      ...windowTerms(b, feedIn),
      rates: b.rates.map(({ unitPrice, measureUnit, volume }, i) => ({
        path: b.path + '/rates/' + i,
        unitPrice,
        measureUnit: measureUnit ?? null,
        volume: volume ?? null,
      })),
    })),
  }
}

/**
 * Project the facts needed to explain a result without copying the private offer. Keep
 * visible free windows separate from the rates that can actually price a bill.
 */
export function evidence(offer: NormalisedOffer) {
  const { interpretation: plan, constraints, priceTerms } = offer
  const { brand, planId, lastUpdated, clock, imports, exports, vpp } = plan
  const bases = [imports.basis, exports.basis]
  const categories = ['wholesale', 'adjusted', 'unresolved'] as const
  return {
    brand,
    planId,
    lastUpdated,
    effectiveFrom: constraints.effectiveFrom,
    effectiveTo: constraints.effectiveTo,
    clock: clock === 'LOCAL' || clock === 'AEST' ? clock : null,
    category: categories.find((c) => bases.includes(c)) ?? ('published' as const),
    fixed: priceTerms.fixed,
    variationPresent: priceTerms.variation !== null,
    supply: offer.supply.map((s) => ({
      path: s.path + '/dailySupplyCharge',
      ...season(s),
      dailyAUD: s.dailyAUD,
      single: s.type === 'SINGLE',
    })),
    imports: prices(imports),
    exports: prices(exports, true),
    // A zero tier may be visible even where adjusted imports have no usable bands.
    freeImport: plan.freeImport.map((b) => ({
      ...windowTerms(b),
      windows: b.windows,
      status: b.status,
      volume: b.volume ?? null,
      unitPrice: b.unitPrice,
      measureUnit: b.measureUnit ?? null,
    })),
    timedExport: plan.timedExport,
    leads: plan.leads.map(({ path, kind }) => ({ path, kind })),
    unverifiedTerms: plan.unverifiedTerms,
    vpp: { participation: vpp.participation, basis: vpp.basis ?? null },
    holds: offer.blockers.map(hold),
  }
}

/**
 * Retain check codes and source paths so callers can explain exclusions without exposing
 * the original eligibility statements or household-specific reasons.
 */
export function screening(screen: ReturnType<typeof screenOffer>) {
  const { status, eligibility, vetoes, questions, dispatchHold } = screen
  const { plan, benefits, preferences } = eligibility
  const checks = ({ status, reasons }: typeof plan) => ({
    status,
    reasons: reasons.map(({ path, code, status }) => ({ path, code, status })),
  })
  return {
    status,
    plan: checks(plan),
    benefits: benefits.map((b) => ({ kind: b.kind, path: b.path, ...checks(b) })),
    effort: preferences.map(({ kind, appliesTo, paths, action, fit }) => ({
      kind,
      appliesTo,
      paths,
      action,
      fit,
    })),
    vetoes,
    questions,
    dispatchHold,
  }
}
