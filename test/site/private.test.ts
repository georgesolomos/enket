import assert from 'node:assert/strict'
import { it } from 'node:test'
import { hash } from '../../src/ingest/store.ts'
import { dates, network, mixed } from '../fixtures/national.ts'
import { privateFiles } from './private.ts'

it('pins the private routes as well as the separate terms and serves only static objects', async () => {
  const p = mixed()
  const selection = {
    ...dates,
    locations: p.sites.map(({ postcode }) => ({ postcode, networks: [p.distributor] })),
    networks: [network(p)],
  }
  const bytes = () => Buffer.from(JSON.stringify(selection))
  const digest = hash(bytes())
  const files = await privateFiles(bytes(), digest)
  assert.equal(files.size, 3)
  assert.ok(files.has('/v1/latest.json'))
  selection.locations[0]!.networks.push('Neighbour')
  await assert.rejects(privateFiles(bytes(), digest), /selection changed/)
  selection.networks[0]!.projection.rows[0]!.name = 'Other'
  await assert.rejects(privateFiles(bytes(), hash(bytes())), /Unreviewed/)
})
