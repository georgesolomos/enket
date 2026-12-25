import { fixture } from './window-fixture.ts'
import { hash } from '../src/ingest/store.ts'
import { normalise } from '../src/offer.ts'

// Complete the reduced shapes with fictional service and qualification data.
export function solarFixture() {
  const { study, candidate } = fixture()
  const data = structuredClone(candidate.offer.detail)
  const c = data.electricityContract
  Object.assign(c, {
    pricingModel: 'TIME_OF_USE',
    fees: [{ type: 'CONNECTION' }],
    paymentOption: ['DIRECT_DEBIT'],
    eligibility: [{ type: 'EXISTING_SMART_METER', description: 'Test smart meter qualification' }],
  })
  const bands = c.tariffPeriod[0]!['timeOfUseRates'] as Record<string, unknown>[]
  for (const [i, type] of ['PEAK', 'OFF_PEAK', 'SHOULDER', 'SHOULDER1'].entries())
    bands[i]!['type'] = type
  const entries = c['solarFeedInTariff'] as Record<string, unknown>[]
  for (const [i, entry] of entries.entries()) {
    Object.assign(entry, { scheme: 'OTHER', payerType: 'RETAILER' })
    const [band] = entry['timeVaryingTariffs'] as Record<string, unknown>[]
    band!['type'] = i === 2 ? 'OFF_PEAK' : 'PEAK'
  }
  const raw = Buffer.from(JSON.stringify({ data }))
  const listing = { ...data, endpoint: study.endpoint }
  const source = { raw, listing, archiveDate: '2026-12-24' }
  const pin = {
    endpoint: listing.endpoint,
    planId: data.planId,
    lastUpdated: data.lastUpdated,
    sha256: hash(raw),
  }
  study.sha256 = pin.sha256
  candidate.capture.sha256 = pin.sha256
  candidate.offer = normalise(data)
  return { pin, study, candidate, source, data, c, bands, entries }
}
