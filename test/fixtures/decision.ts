import { preserve } from '../../src/ingest/history.ts'
import { put } from '../../src/ingest/store.ts'
import { input } from './catalogue.ts'
import { versions } from './pilot.ts'
import { area } from './tariff.ts'

export function exercise(root: string) {
  const source = preserve(root, input(versions()[0]).capture, area)
  const quote = 'Exercise only. One cent per kWh excluding GST for this revision.'
  return {
    ...source,
    action: 'approve',
    id: 'test-only',
    actor: 'private reviewer',
    reason: 'Hypothetical retailer agreement',
    at: '2026-12-01T00:00:00Z',
    expires: '2027-01-01T00:00:00Z',
    supersedes: null,
    proposal: 'Use two cents',
    citations: [
      {
        source: 'https://example.org/exercise',
        locator: 'clause 1',
        quote,
        sha256: put(root, Buffer.from(quote)),
      },
    ],
    field: 'retailer',
    offerType: 'MARKET',
    slot: 'RETAILER/OTHER/singleTariff/P1Y',
    unit: 'AUD/KWH',
    value: { basis: 'corrected', audPerKWh: '0.01', gst: 'excluded', applies: 'revision' },
  } as const
}
