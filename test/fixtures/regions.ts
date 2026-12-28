import { hash } from '../../src/ingest/store.ts'
import type { Catalogue } from '../../src/engine.ts'
import { regionalReviews } from '../../src/home/regional-reviews.ts'

// Portable test releases only. Dates exercise freshness, not a publication schedule.
const header = {
  schema: 'regional-1',
  rulesId: 'timers-1+adelaide-39',
  generatedAt: '2026-12-28T23:00:00Z',
}
const observedAt = '2026-12-28T22:00:00Z'
export function sampleRelease(pilot?: Catalogue) {
  const files: Record<string, string> = {}
  for (const [distributor, reviews] of Map.groupBy(regionalReviews, (r) => r.distributor)) {
    const keys = reviews.flatMap((r) => Object.values(r.keys))
    files[distributor] = JSON.stringify({ ...header, distributor, observedAt, keys })
  }
  if (pilot)
    files[pilot.distributor] = JSON.stringify({
      ...header,
      distributor: pilot.distributor,
      observedAt: pilot.observedAt,
      pilot,
    })
  const manifest = {
    ...header,
    reviewAfter: '2027-01-05T00:00:00Z',
    locations: [
      { postcode: '5000', networks: ['SA Power Networks'] },
      { postcode: '2000', networks: ['Ausgrid'] },
      { postcode: '2250', networks: ['Ausgrid', 'Endeavour'] },
      { postcode: '3075', networks: ['AusNet Services (electricity)'] },
      { postcode: '4000', networks: ['Energex'] },
      { postcode: '7000', networks: ['TasNetworks'] },
      { postcode: '4870', networks: ['Ergon'] },
    ],
    files: Object.entries(files).map(([distributor, json]) => ({
      distributor,
      sha256: hash(json),
    })),
  }
  return { manifest, files }
}
