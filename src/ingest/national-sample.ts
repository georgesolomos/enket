import { regionalLocations, regionalReviews } from './regional-reviews.ts'
import { capturedAt, strategies } from './national-reviews.ts'
import type { Observations } from '../home/validity.ts'

const locations = [
  ...regionalLocations,
  { postcode: '2600', networks: ['Evoenergy'] },
  {
    postcode: '2537',
    networks: ['Essential Energy', 'Essential Energy Standard', 'Essential Energy Far West'],
  },
  { postcode: '3000', networks: ['Citipower'] },
  { postcode: '3046', networks: ['Jemena'] },
  { postcode: '3220', networks: ['Powercor'] },
  { postcode: '3199', networks: ['United Energy'] },
  { postcode: '6000', networks: ['Western Power'] },
  { postcode: '6725', confirmArea: 'Broome town supply', networks: ['Horizon Power'] },
  { postcode: '0800', networks: ['Power and Water'] },
] as const
const observations: Observations = {}
for (const row of regionalReviews) {
  for (const key of Object.values(row.keys))
    observations[key] = { observedAt: capturedAt[row.planId], failed: false }
}
for (const { rows } of strategies) {
  for (const row of rows)
    observations[row.key] = { observedAt: capturedAt[row.planId], failed: false }
}

// Dated research exercise. Adelaide has its own exact source inputs and commitment.
export const nationalSample = {
  generatedAt: '2026-12-29T03:25:30Z',
  observedAt: '2026-12-29T03:23:05.882Z',
  reviewAfter: '2027-01-05T00:00:00Z',
  locations,
  reviews: regionalReviews,
  observations,
  strategies,
}
