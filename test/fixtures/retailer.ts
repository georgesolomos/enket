import assert from 'node:assert/strict'
import type { Reader } from '../../src/ingest/source.ts'

export const capturedAt = '2026-12-01T00:00:00Z'

export function createRetailer() {
  const listing = {
    brand: 'grid',
    displayName: 'Solar',
    customerType: 'RESIDENTIAL',
    fuelType: 'ELECTRICITY',
    planId: 'one@EME',
    lastUpdated: '2026-11-30T00:00:00Z',
  }
  const rate = { unitPrice: '0.32' }
  const window = { startTime: '12:00' }
  const contract = {
    terms: 'Participation is optional.',
    tariffPeriod: [
      {
        rateBlockUType: 'timeOfUseRates',
        timeOfUseRates: [{ rates: [rate], timeOfUse: [window] }],
      },
    ],
  }
  const rows = [listing]
  const details: string[] = []

  // One listing per page so pagination and partial failures need only two plans.
  const reader: Reader = async ({ url, version }) => {
    const { pathname, searchParams } = new URL(url)
    if (version === 1) {
      const page = Number(searchParams.get('page'))
      assert.ok(
        Number.isInteger(page) && page >= 1 && page <= Math.max(rows.length, 1),
        'Unexpected page ' + page,
      )
      return Buffer.from(
        JSON.stringify({
          data: { plans: rows.slice(page - 1, page) },
          meta: { totalPages: rows.length, totalRecords: rows.length },
        }),
      )
    }
    const id = decodeURIComponent(pathname.split('/').at(-1)!)
    const row = rows.find((p) => p.planId === id)
    assert.ok(row, 'Unexpected detail request ' + id)
    details.push(id)
    return Buffer.from(JSON.stringify({ data: { ...row, electricityContract: contract } }))
  }
  return { listing, rows, contract, rate, window, reader, details }
}
