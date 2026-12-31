import { readFileSync } from 'node:fs'
import { z } from 'zod'
import { retailerStatus, refresh, load, verify } from './snapshot.ts'
import { queue, task, proposal, check, approve } from './review.ts'
import { decision, record, history } from './history.ts'
import { managedBuild, managedRegion, receipt } from './managed.ts'
import { decodeText, put, recoverWriter, retention } from './store.ts'
import { httpReader } from './source.ts'
import { inspectOffer, assessOffer } from '../interpret/inspect.ts'

const root = process.env['ENKET_HOME'] || '.enket'
const [command, ...args] = process.argv.slice(2)
const input = () => JSON.parse(decodeText(readFileSync(args[0] ?? 0)))
async function refreshDirectory() {
  const directory = readFileSync(
    new URL('../../audit/discovery/endpoints.txt', import.meta.url),
    'utf8',
  )
    .trim()
    .split('\n')
  const chosen = args.filter((x) => x !== '--force' && x !== '--smaller-pages')
  const endpoints = chosen.length === 1 && chosen[0] === '--all' ? directory : chosen
  if (!endpoints.length || endpoints.some((k) => !directory.includes(k)))
    throw Error('Specify directory endpoints or --all')
  const request = httpReader()
  let lists = 0,
    details = 0
  const { id, data } = await refresh({
    root,
    endpoints,
    force: args.includes('--force'),
    pageSize: args.includes('--smaller-pages') ? 950 : 1000,
    reader: (spec, report) => {
      if (spec.version === 1) lists++
      else details++
      return request(spec, report)
    },
  })
  const results = endpoints.map((endpoint) => {
    const r = data.retailers[endpoint]!
    const freshness = retailerStatus(r, Date.now())
    if (freshness.stale) process.exitCode = 1
    return {
      endpoint,
      ...freshness,
      lastSuccess: r.lastSuccess,
      error: r.error,
      plans: r.plans.length,
      deferred: r.deferred.length,
    }
  })
  return { snapshot: id, lists, details, results }
}

function assessProfile() {
  const [endpoint, planId, path, at] = args
  if (!endpoint || !planId || !path || !at || args.length !== 4)
    throw Error('Expected endpoint, plan ID, profile path and ISO evaluation instant')
  return assessOffer(root, endpoint, planId, JSON.parse(readFileSync(path, 'utf8')), at)
}

async function managedCommand() {
  switch (command) {
    case 'decision-schema':
      return z.toJSONSchema(decision)
    case 'cite':
      return { sha256: put(root, readFileSync(args[0] ?? 0)) }
    case 'decide':
      return { revision: await record(root, input()) }
    case 'history':
      return history(root, args[0])
    case 'regional':
      return managedRegion(root, input(), new Date().toISOString())
    case 'managed':
      return managedBuild(root, input(), new Date().toISOString())
    case 'receipt':
      return receipt(root, args[0] ?? '')
    default:
      throw Error('Unknown ingestion command')
  }
}

function archiveCommand() {
  switch (command) {
    case 'recover-writer':
      return recoverWriter(root)
    case 'retention':
      if (args.length && (args.length !== 1 || args[0] !== '--clean'))
        throw Error('Expected retention [--clean]')
      return retention(root, { clean: args[0] === '--clean' })
    case 'refresh':
      return refreshDirectory()
    case 'verify':
      return verify(root, args[0])
    case 'snapshot':
      return load(root, args[0])
    default:
      return managedCommand()
  }
}

function main() {
  switch (command) {
    case 'inspect': {
      const [endpoint, planId, profile] = args
      if (!endpoint || !planId || args.length > 3)
        throw Error('Expected endpoint, plan ID and optional profile path')
      return inspectOffer(
        root,
        endpoint,
        planId,
        profile ? JSON.parse(readFileSync(profile, 'utf8')) : undefined,
      )
    }
    case 'assess':
      return assessProfile()
    case 'queue':
      return queue(root)
    case 'task':
      return task(root, args[0] ?? '')
    case 'schema':
      return z.toJSONSchema(proposal)
    case 'check':
      return check(root, input())
    case 'approve': {
      if (!args.length || args.length > 2)
        throw Error('Expected proposal file and optional UTC expiry')
      return approve(root, input(), args[1])
    }
    default:
      return archiveCommand()
  }
}
try {
  console.log(JSON.stringify(await main(), null, 2))
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e))
  process.exitCode = 1
}
