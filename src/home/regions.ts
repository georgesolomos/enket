import { strategyReview, compareStrategies, verifyStrategies } from './strategy-region.ts'
import { regulation, standingTargets, successor } from './rollover.ts'
import { observation, sourceAges, validateObservations } from './validity.ts'
import { z } from 'zod'
import { instant, release } from './terms.ts'
import { adelaide, openAdelaide } from './adelaide.ts'
import { request, type HomeRequest } from './day.ts'
import { canonical, sha256Of } from '../canonical.ts'
import { regionalReview, digest, postcode } from './regional-review.ts'
import { compareDatedRegion } from './dated-region.ts'

const unique = (values: string[]) => new Set(values).size === values.length
const networkName = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9 ()&.'-]*$/)
  .refine((n) => n.trim() === n)
const locations = z
  .array(
    z.strictObject({
      postcode,
      confirmArea: networkName.optional(),
      networks: z.array(networkName).min(1).refine(unique),
    }),
  )
  .min(1)
  .refine((rows) => unique(rows.map((r) => r.postcode)))

export const regionalFormat = {
  schema: 'regional-5',
  rulesId: 'strategies-1+timers-2+' + release.rulesId,
} as const
const header = {
  schema: z.literal(regionalFormat.schema),
  rulesId: z.literal(regionalFormat.rulesId),
  generatedAt: instant,
}
const sa = z.literal('SA Power Networks')
const network = z.enum(['Ausgrid', 'AusNet Services (electricity)', 'Energex'])
const strategyNetwork = networkName.refine((n) => !network.safeParse(n).success && n !== sa.value)
const descriptor = z.union([
  z.strictObject({ distributor: strategyNetwork, sha256: digest, strategySha256: digest }),
  z.strictObject({ distributor: network, sha256: digest }),
  z.strictObject({ distributor: sa, sha256: digest, termsSha256: digest }),
])
export const manifest = z
  .strictObject({ ...header, reviewAfter: instant, locations, files: z.array(descriptor) })
  .refine((m) => Date.parse(m.generatedAt) < Date.parse(m.reviewAfter))
  .refine((m) => unique(m.files.map((f) => f.distributor)) && unique(m.files.map((f) => f.sha256)))
  .refine(({ files, locations }) =>
    files.every((f) => locations.some((l) => l.networks.includes(f.distributor))),
  )
const captures = {
  successors: z.array(successor),
  observedAt: instant,
  observations: z.record(z.string(), observation),
}
const file = z
  .union([
    z.strictObject({
      ...header,
      ...captures,
      distributor: strategyNetwork,
      strategies: z.array(strategyReview).min(1),
    }),
    z.strictObject({ ...header, ...captures, distributor: sa, ...adelaide }),
    z.strictObject({
      ...header,
      ...captures,
      distributor: network,
      reviews: z.array(regionalReview).min(1),
    }),
  ])
  .refine((f) => Date.parse(f.observedAt) <= Date.parse(f.generatedAt))

type Manifest = z.infer<typeof manifest>
function resolve(index: Manifest, code: string, choice?: string) {
  const location = index.locations.find((row) => row.postcode === code)
  if (!location) return { status: 'unsupported' as const }
  const { networks, confirmArea } = location
  if (confirmArea && choice === undefined)
    return { status: 'choose-network' as const, networks, confirmArea }
  if (confirmArea && !networks.includes(choice ?? '')) return { status: 'unsupported' as const }
  if (choice === undefined && networks.length > 1)
    return { status: 'choose-network' as const, networks }
  const distributor = choice ?? networks[0]!
  if (!networks.includes(distributor)) return { status: 'network-mismatch' as const, networks }
  const selected = index.files.find((f) => f.distributor === distributor)
  if (!selected) return { status: 'no-reviewed-plans' as const, distributor }
  return { status: 'available' as const, distributor, sha256: selected.sha256 }
}

/**
 * Resolve an exact postcode in a trusted application manifest locally.
 * Ask for a distributor on ambiguous coverage. Only the returned digest
 * is needed to address a file. Missing coverage says nothing about eligibility.
 */
export function resolveRegion(source: unknown, code: string, distributor?: string) {
  return resolve(manifest.parse(source), postcode.parse(code), distributor)
}

type DatedFile = Extract<z.infer<typeof file>, { reviews: unknown }>
async function datedEntries(index: Manifest, data: DatedFile) {
  const { distributor, observedAt, generatedAt } = data
  const seen = new Set<string>()
  const entries = data.reviews.flatMap((review) => {
    if (review.distributor !== distributor) throw Error('Wrong review network')
    if (Date.parse(review.lastUpdated) > Date.parse(observedAt))
      throw Error('Revision after observation')
    if (Date.parse(review.reviewedOn) > Date.parse(generatedAt))
      throw Error('Review after generation')
    const { endpoint, planId, lastUpdated } = review
    const revision = canonical([endpoint, planId, lastUpdated])
    if (seen.has(revision)) throw Error('Duplicate regional revision')
    seen.add(revision)
    return Object.entries(review.keys).map(([postcode, key]) => ({ postcode, key, review }))
  })
  await Promise.all(
    entries.map(async ({ review, postcode, key }) => {
      if (resolve(index, postcode, distributor).status !== 'available')
        throw Error('Outside reviewed network')
      const { endpoint, planId, lastUpdated, sha256 } = review
      const scope = { endpoint, planId, lastUpdated, distributor, postcode }
      if ((await sha256Of(canonical([scope, sha256]))) !== key) throw Error('Regional key mismatch')
    }),
  )
  return entries
}

async function validatePilot(
  index: Manifest,
  data: Extract<z.infer<typeof file>, { pilot: unknown }>,
  termsSha256: string,
) {
  const content = data.pilot
  if (content.observedAt !== data.observedAt) throw Error('Observation mismatch')
  if (resolve(index, content.postcode, data.distributor).status !== 'available')
    throw Error('Outside pilot network')
  if (data.creditReviews.some((r) => Date.parse(r.from) > Date.parse(data.generatedAt)))
    throw Error('Credit review after generation')
  return openAdelaide(data, termsSha256, data.successors)
}

async function strategyEntries(
  index: Manifest,
  data: Extract<z.infer<typeof file>, { strategies: unknown }>,
  terms: string,
) {
  const { distributor, strategies, generatedAt } = data
  for (const row of strategies) {
    if (
      row.distributor !== distributor ||
      resolve(index, row.postcode, distributor).status !== 'available'
    )
      throw Error('Outside strategy network')
    if (
      row.source === 'manual' &&
      row.endpoint === 'horizon-power' &&
      !index.locations.find((l) => l.postcode === row.postcode)?.confirmArea
    )
      throw Error('Confirm town supply before using a regional tariff')
    const source = data.observations[row.key]
    if (
      !source ||
      Date.parse(row.reviewedAt) > Date.parse(generatedAt) ||
      (row.source === 'single-rate' && Date.parse(row.reviewedAt) < Date.parse(row.lastUpdated))
    )
      throw Error('Invalid strategy chronology')
  }
  await verifyStrategies(strategies, terms)
  return strategies
}

async function openComparisons(
  index: Manifest,
  data: z.infer<typeof file>,
  entry: Manifest['files'][number],
) {
  const { observations, observedAt, successors, generatedAt } = data
  if ('pilot' in data) {
    if (!('termsSha256' in entry)) throw Error('Missing pilot commitment')
    const compare = await validatePilot(index, data, entry.termsSha256)
    const { versions, quote } = data.pilot
    validateObservations(
      observations,
      quote ? [...versions, { key: quote.key }] : versions,
      observedAt,
    )
    return {
      compare,
      windows: regulation(standingTargets([], data), successors, generatedAt),
    }
  }
  if ('strategies' in data) {
    if (!('strategySha256' in entry)) throw Error('Missing strategy commitment')
    const rows = await strategyEntries(index, data, entry.strategySha256)
    validateObservations(observations, rows, observedAt)
    return {
      compare: (query: ReturnType<typeof request.parse>) => compareStrategies(rows, query),
      windows: regulation([], successors, generatedAt),
    }
  }
  const versions = await datedEntries(index, data)
  const rows = versions.map(({ key, review }) => ({ key, lastUpdated: review.lastUpdated }))
  validateObservations(observations, rows, observedAt)
  return {
    compare: (query: ReturnType<typeof request.parse>) => compareDatedRegion(versions, query),
    windows: regulation(standingTargets(versions), successors, generatedAt),
  }
}

/**
 * Verify an immutable UTF-8 JSON file against a trusted manifest in a secure
 * context. Keep the returned comparison function local to the worker.
 * Recheck the chosen network on every visit. Old files retain their age
 * and stale flag. Invalid files throw without replacing a usable release.
 */
export async function openRegion(source: unknown, raw: string) {
  const index = manifest.parse(source)
  const sha256 = await sha256Of(raw)
  const descriptor = index.files.find((f) => f.sha256 === sha256)
  if (!descriptor) throw Error('Unknown catalogue digest')
  const data = file.parse(JSON.parse(raw))
  const { distributor, generatedAt, observedAt } = data
  if (descriptor.distributor !== distributor || generatedAt !== index.generatedAt)
    throw Error('Regional release mismatch')
  const { compare, windows } = await openComparisons(index, data, descriptor)
  return (input: HomeRequest, choice?: string) => {
    const query = request.parse(input)
    const route = resolve(index, query.home.postcode, choice)
    if (route.status !== 'available' || route.sha256 !== sha256)
      throw Error('Choose the matching network file')
    const { reviewAfter } = index
    const at = Date.parse(query.at)
    const comparison = compare(query)
    return {
      schema: index.schema,
      rulesId: index.rulesId,
      sha256,
      distributor,
      coverage: 'partial' as const,
      regulation: windows(at, query.home.postcode),
      sources: sourceAges(data.observations, at),
      creditReviews:
        'pilot' in data
          ? data.creditReviews.map(({ key, from, until }) => ({
              key,
              from,
              until,
              active: at >= Date.parse(from) && at < Date.parse(until),
            }))
          : [],
      freshness: {
        generatedAt,
        observedAt,
        reviewAfter,
        stale: at >= Date.parse(reviewAfter),
        beforeObservation: at < Date.parse(observedAt),
      },
      comparison,
    }
  }
}
