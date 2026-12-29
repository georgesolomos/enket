import { it } from 'node:test'
import assert from 'node:assert/strict'
import { assets } from '../../site/build.ts'
import { html, amount, energy } from '../../site/html.ts'
it('builds only static assets with no embedded offers, tracking or legacy prices', async () => {
  const files = await assets()
  assert.deepEqual([...files.keys()], ['/index.html', '/style.css', '/app.js', '/worker.js'])
  for (const body of files.values()) {
    assert.doesNotMatch(
      body,
      /@EME|@VEC|zerohero|solarmax|free4|regional-5|home-39|\.enket\/|audit\/raw|sendBeacon|localStorage|sessionStorage|indexedDB/i,
    )
  }
  assert.doesNotMatch(files.get('/app.js')!, /\bfetch\(|XMLHttpRequest|WebSocket/)
})
it('escapes interpolations, including quotes and nested labels', () => {
  const literal = '<img src="x">'
  assert.equal(
    html`<label>${[literal, html`<b>${'&'}</b>`]}</label>`.value,
    '<label>&lt;img src=&quot;x&quot;&gt;<b>&amp;</b></label>',
  )
})
it('distinguishes unknown, zero, a small credit and a small charge', () => {
  assert.deepEqual(
    [null, '0', '-0.0001', '0.0001'].map((x) => amount(x)),
    ['Unknown', '$0.00', '−< $0.01', '< $0.01'],
  )
  assert.deepEqual([null, '0', '0.0002'].map(energy), ['Unknown', '0 kWh', '< 0.01 kWh'])
})
