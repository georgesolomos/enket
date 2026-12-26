import { readFileSync, mkdirSync, existsSync, writeFileSync, renameSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'

import { root, endpoints, catalogue, select } from './catalogue.mjs'
mkdirSync(root, { recursive: true })
async function get(brand, id, page = 1, electric = false) {
  const file =
    root +
    '/' +
    (electric ? 'electric-' : '') +
    brand +
    (id ? '-' + encodeURIComponent(id) : '.' + page) +
    '.json'
  const parse = (raw) => {
    const result = JSON.parse(raw)
    if (
      id
        ? result.data?.planId !== id
        : !Array.isArray(result.data?.plans) || !Number.isInteger(result.meta?.totalPages)
    )
      throw Error('unexpected payload')
    return result
  }
  if (existsSync(file)) return parse(readFileSync(file))
  const base = 'https://cdr.energymadeeasy.gov.au/' + brand + '/cds-au/v1/energy/plans'
  const url =
    base +
    (id
      ? '/' + encodeURIComponent(id)
      : '?' + (electric ? 'fuelType=ELECTRICITY&' : '') + 'page-size=1000&page=' + page)
  for (let attempt = 0; attempt < 3; attempt++) {
    await wait(250)
    const res = await fetch(url, {
      headers: { 'x-v': id ? '3' : '1' },
      signal: AbortSignal.timeout(20000),
      redirect: 'error',
    })
    if (res.status === 429 || res.status >= 500) {
      await wait(1000 * (Number(res.headers.get('retry-after')) || 2 ** (attempt + 1)))
      continue
    }
    if (!res.ok) throw Error('HTTP ' + res.status)
    const raw = Buffer.from(await res.arrayBuffer())
    const result = parse(raw)
    writeFileSync(file + '.tmp', raw)
    renameSync(file + '.tmp', file)
    return result
  }
  throw Error('retry budget exceeded')
}
if (process.argv[2] === 'list') {
  for (const brand of endpoints) {
    try {
      const first = await get(brand)
      const rows = [...first.data.plans]
      for (let p = 2; p <= first.meta.totalPages; p++)
        rows.push(...(await get(brand, null, p)).data.plans)
      if (new Set(rows.map((p) => p.planId)).size < rows.length) {
        const filtered = await get(brand, null, 1, true)
        for (let p = 2; p <= filtered.meta.totalPages; p++) await get(brand, null, p, true)
      }
      console.log(brand, first.meta.totalRecords)
    } catch (e) {
      console.error(brand, e.message, e.cause?.message)
      process.exitCode = 1
    }
  }
}
if (process.argv[2] === 'details') {
  const queue = select(catalogue().offers)
  console.log('Selected', queue.length)
  async function worker() {
    while (queue.length) {
      const { endpoint, planId } = queue.shift()
      try {
        await get(endpoint, planId)
      } catch (e) {
        console.error(endpoint, planId, e.message)
        process.exitCode = 1
      }
    }
  }
  await Promise.all([worker(), worker(), worker()])
}
