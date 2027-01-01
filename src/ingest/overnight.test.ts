import assert from 'node:assert/strict'
import { it } from 'node:test'
import { recurring } from '../../test/fixtures/national.ts'
import { allUsage } from './overnight.ts'

it('keeps all household imports on the reviewed Ausgrid SolarMax window only', () => {
  const at = '2027-01-01T05:35:33Z'
  const offer = {
    ...recurring(),
    endpoint: 'covau',
    planId: 'COV1117610MRE3@EME',
    lastUpdated: '2026-09-30T14:05:27.676Z',
    sha256: '2915fc48433589362bad72fb34f85a1775d83f176936ce4522c6c56375026e38',
    offerType: 'MARKET' as const,
  }
  assert.ok(allUsage(offer, 'Ausgrid', at))
  assert.ok(!allUsage(offer, 'Endeavour', at))
  assert.ok(!allUsage(offer, 'Ausgrid', '2027-01-01T05:35:32Z'))
  for (const change of [
    { controlledLoad: true },
    { offerType: 'STANDING' as const },
    { sha256: 'a'.repeat(64) },
    { lastUpdated: at },
    { planId: 'OTHER' },
    { endpoint: 'other' },
  ])
    assert.ok(!allUsage({ ...offer, ...change }, 'Ausgrid', at))
})
