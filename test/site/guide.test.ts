import assert from 'node:assert/strict'
import { test } from 'node:test'
import { guidePath, onGuide } from '../../site/guide.ts'

test('The guide is a sibling page and drops the submitted home', () => {
  const home = new URL('https://example.org/enket/#postcode=2113&solar=10&battery=32')
  const guide = new URL(guidePath, home)
  assert.equal(guide.href, 'https://example.org/enket/how-enket-works.html')
  assert.equal(onGuide(guide.pathname), true)
  assert.equal(onGuide(home.pathname), false)
  assert.equal(onGuide('/other-how-enket-works.html'), false)
})
