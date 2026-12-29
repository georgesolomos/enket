import { request, type Query } from '../../src/national/request.ts'
import type { Row } from '../html.ts'

export type HouseholdRates = NonNullable<Query['manual']>
export type Supply = Pick<HouseholdRates, 'postcode' | 'distributor'> & { solar: boolean }
export type Reference = string | HouseholdRates | null
export type Draft = Record<
  Exclude<keyof HouseholdRates, 'postcode' | 'distributor' | 'periods'>,
  string
>
type CataloguePlan = Pick<Row, 'label' | 'status' | 'facts'>
const manual = request.shape.manual.unwrap()

/** A household estimate follows the original postcode and network. */
export function sameSupply(a: Pick<Supply, 'postcode' | 'distributor'>, b: Supply) {
  return a.postcode === b.postcode && a.distributor === b.distributor
}

/** Only copy a schedule the ordinary and evening fields can represent. */
function compatible({ facts, status }: CataloguePlan) {
  if (status === 'review-inactive' || facts.kind !== 'recurring') return
  if (
    facts.purchaseGST !== 'included' ||
    facts.controlledLoad ||
    facts.payment ||
    facts.reward ||
    facts.sale
  )
    return
  const rates = facts.imports
  if (!rates || rates.window || rates.night !== rates.midday || rates.shoulder !== rates.midday)
    return
  if (
    !manual.shape.usageAUDPerKWh.safeParse(rates.midday).success ||
    !manual.shape.peakAUDPerKWh.safeParse(rates.peak).success
  )
    return
  return {
    supplyAUD: manual.shape.supplyAUD.safeParse(facts.supplyAUD).data ?? '',
    usageAUDPerKWh: rates.midday,
    peakAUDPerKWh: rates.peak,
    directAUDPerKWh:
      facts.creditDates === 'revision'
        ? (manual.shape.directAUDPerKWh.safeParse(facts.directAUDPerKWh).data ?? '')
        : '',
  }
}

/** Start a fresh draft after a search. Preserve a household's own credit
 * when editing its import prices with solar temporarily switched off. */
export function rateDraft(supply: Supply, source?: HouseholdRates | CataloguePlan): Draft {
  const blank = {
    name: 'My plan',
    supplyAUD: '',
    usageAUDPerKWh: '',
    peakAUDPerKWh: '',
    directAUDPerKWh: '',
  }
  if (!source) return blank
  if ('facts' in source) {
    if (!sameSupply(source.facts, supply)) return blank
    const prices = compatible(source)
    if (!prices) return blank
    return {
      name: source.label,
      ...prices,
      directAUDPerKWh: supply.solar ? prices.directAUDPerKWh : '',
    }
  }
  if (!sameSupply(source, supply)) return blank
  return {
    name: source.name,
    supplyAUD: source.supplyAUD,
    usageAUDPerKWh: source.usageAUDPerKWh,
    peakAUDPerKWh: source.peakAUDPerKWh ?? '',
    directAUDPerKWh: source.directAUDPerKWh ?? '',
  }
}

/** Validate the bill fields with the worker schema, keeping exact decimals and confirmed zeroes. */
export function householdRates(draft: Draft, supply: Supply) {
  return manual.safeParse({
    postcode: supply.postcode,
    distributor: supply.distributor,
    name: draft.name.trim(),
    supplyAUD: draft.supplyAUD.trim(),
    usageAUDPerKWh: draft.usageAUDPerKWh.trim(),
    peakAUDPerKWh: draft.peakAUDPerKWh.trim() || undefined,
    directAUDPerKWh: draft.directAUDPerKWh.trim() || undefined,
  })
}
