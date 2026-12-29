import { z } from 'zod'
import { householdPeriods, request, type Query } from '../src/national/request.ts'
import { digest, label } from '../src/national/terms.ts'
import type { Response, Visit } from '../src/national/worker.ts'

type Choice = Visit['staticVisit']['choice']
const units = 'AUD;AUD/day;AUD/kWh;kW;kWh;kWh/kW/day;percent'
const choice = z.union([label, z.strictObject({ distributor: label, confirmArea: label })])
const profile = z.strictObject({
  schema: z.enum(['enket-home-1', 'enket-home-2']),
  units: z.literal(units),
  query: request,
  choice: choice.optional(),
})
const report = profile.extend({
  schema: z.enum(['enket-result-1', 'enket-result-2']),
  snapshot: digest,
  estimates: z.array(
    z.strictObject({ key: digest, annualAUD: z.string().nullable(), reasons: z.array(z.string()) }),
  ),
})
function upgrade(query: Query) {
  const m = query.manual
  if (!m) return query
  const { peakAUDPerKWh, ...fields } = m
  return { ...query, manual: { ...fields, periods: householdPeriods(m) } }
}
export const fileLimit = 1024 * 1024
export function save(query: Query, choice: Choice, response?: Response) {
  const base = { units, choice, query: upgrade(request.parse(query)) }
  if (!response?.result) return JSON.stringify({ ...base, schema: 'enket-home-2' }, null, 2)
  const c = response.result.comparison
  const estimates = c.comparison.displayKeys.map((key) => {
    const a = c.versions[key]!.annualAUD
    return a.status === 'held'
      ? { key, annualAUD: null, reasons: a.reasons }
      : { key, annualAUD: a.value, reasons: [] }
  })
  return JSON.stringify(
    { ...base, schema: 'enket-result-2', snapshot: response.snapshot, estimates },
    null,
    2,
  )
}
// A saved estimate or date never determines the live price.
export function restore(text: string) {
  if (new TextEncoder().encode(text).length > fileLimit) throw Error('File too large')
  const { query, choice, schema } = z.union([profile, report]).parse(JSON.parse(text))
  if (query.manual && schema.endsWith('-1') === !!query.manual.periods)
    throw Error('Unexpected rate version')
  return { query: upgrade(query), choice }
}
export function download(text: string, kind: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'enket-' + kind + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
