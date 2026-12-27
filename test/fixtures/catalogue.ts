import { hash } from '../../src/ingest/store.ts'
import type { Capture } from '../../src/ingest/credits.ts'
import { buildCatalogue, type Selection } from '../../src/ingest/catalogue.ts'
import { at } from './home.ts'
import { area } from './tariff.ts'

type OfferFixture = {
  selection: Selection
  brand?: string
  displayName: string
  electricityContract: object
  type: string
  effectiveFrom: string
  effectiveTo?: string | undefined
}

export function input({ selection, ...fields }: OfferFixture) {
  const { endpoint, planId, lastUpdated } = selection.scope
  const listing = {
    brand: fields.brand ?? endpoint,
    planId,
    lastUpdated,
    customerType: 'RESIDENTIAL',
    fuelType: 'ELECTRICITY',
    displayName: fields.displayName,
  }
  const geography = { includedPostcodes: [area.postcode], distributors: [area.distributor] }
  const raw = Buffer.from(JSON.stringify({ data: { ...fields, ...listing, geography } }))
  const capture: Capture = {
    endpoint,
    listing: {
      ...listing,
      type: fields.type,
      effectiveFrom: fields.effectiveFrom,
      ...(fields.effectiveTo && { effectiveTo: fields.effectiveTo }),
      geography,
    },
    raw,
    sha256: hash(raw),
  }
  return { capture, selection: structuredClone(selection) }
}

export function createCatalogue(...offers: OfferFixture[]) {
  return buildCatalogue(at, offers.map(input), [])
}
