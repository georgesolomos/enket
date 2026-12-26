import { readFileSync } from 'node:fs'
export { digest, clean, network, deferred, key, label, family, select } from './selection.ts'

export const root = 'audit/raw/discovery'
export const endpoints = readFileSync('audit/discovery/endpoints.txt', 'utf8').trim().split('\n')

export function catalogue() {
  const offers = [],
    coverage = []
  for (const endpoint of endpoints) {
    const read = (page) => JSON.parse(readFileSync(root + '/' + endpoint + '.' + page + '.json'))
    const first = read(1)
    const rows = [...first.data.plans]
    for (let page = 2; page <= first.meta.totalPages; page++) rows.push(...read(page).data.plans)
    const plans = new Map()
    for (const p of rows) {
      if (!p.planId) throw Error('Missing plan ID: ' + endpoint)
      if (p.customerType === 'RESIDENTIAL' && p.fuelType === 'ELECTRICITY')
        plans.set(p.planId, { ...p, endpoint })
    }
    coverage.push({
      endpoint,
      expected: first.meta.totalRecords,
      received: rows.length,
      duplicateIds: rows.length - new Set(rows.map((p) => p.planId)).size,
      residential: plans.size,
    })
    offers.push(...plans.values())
  }
  return { offers, coverage }
}
