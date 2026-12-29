import { catalogue as catalogueSchema, type Catalogue } from './catalogue.ts'
import { request as requestSchema, type HomeRequest } from './day.ts'
import { dailyRevision } from './pilot-daily.ts'
import { evaluateHome } from './household.ts'

/**
 * Compare a trusted local catalogue at the requested instant. A first visit
 * needs only that instant, postcode and solar and battery ownership.
 *
 * All active versions remain inspectable. Filters narrow recurring suggestions
 * while the exact current plan stays independent. Kept versions and stars
 * apply only to exact keys in the recurring selection. Dated examples describe
 * specific days and cannot establish annual savings or permission to charge.
 * Read recommendations for suggested actions and comparison for picks and
 * display order. Explanations cover all recurring keys. An unavailable
 * explicit export pair remains held even when another pair is priced.
 *
 * A postcode outside the pilot yields unsupported coverage and no offers.
 * @throws On invalid inputs or multiple active choices for one plan.
 * @example
 * const comparison = compareHome(catalogue, {
 *   at: '2026-12-26T05:17:00Z',
 *   home: { postcode: '5000', solar: true, battery: true },
 * })
 * // The example assumes 10 kW solar and 32 kWh usable storage.
 */
export function compareHome(source: Catalogue, input: HomeRequest) {
  const catalogue = catalogueSchema.parse(source)
  const request = requestSchema.parse(input)
  return evaluateHome(catalogue, request, dailyRevision)
}
