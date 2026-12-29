import { checkReset } from './reset.mjs'
import { portability } from './helpers/portability.ts'
import assert from 'node:assert/strict'
import { australianEdition } from './fixtures/australia.ts'
import { journeys, ask } from './helpers/australian-journeys.ts'
import { resolved } from './helpers/australian-gaps.ts'
import {
  staticPage,
  staticVisits,
  latest,
  nationalWorker,
  closeStaticPage,
} from './static-refresh.mjs'

export async function checkAustralia(browser, source) {
  await checkReset(browser, source)
  await mixedUpdates(browser, source)
  const files = await australianEdition()
  const { page, calls, setOffline } = await staticPage(browser, source, files)
  try {
    const visit = await staticVisits({ page, calls }, files, nationalWorker)
    let last
    async function compare(q, choice, replace) {
      const route = JSON.stringify([q.home.postcode, choice])
      if (replace) {
        const next = await australianEdition(JSON.parse(files.get(latest)).snapshot)
        for (const [path, body] of next) files.set(path, body)
      }
      // Load using only the three answers before trying an unsupported edit.
      if (replace || last !== route) {
        await setOffline(false)
        const { solar, battery, postcode } = q.home
        const first = await visit(ask(postcode, { solar, battery }), true, choice)
        const expected = [latest, '/v1/objects/' + first.snapshot]
        if (first.route.status === 'available') expected.push('/v1/objects/' + first.route.sha256)
        assert.deepEqual(calls.splice(0), expected)
        await setOffline(true)
        last = route
      }
      const reply = await visit(q, false, choice)
      assert.deepEqual(calls, [])
      return reply
    }
    for (const journey of [...resolved, ...journeys]) {
      await journey.run(compare).catch((cause) => {
        throw Error(journey.name, { cause })
      })
    }
  } finally {
    await closeStaticPage(page)
  }
  console.log(
    journeys.length,
    'Australian journeys matched;',
    resolved.length,
    'P11f gaps resolved.',
  )
}

async function mixedUpdates(browser, source) {
  const files = new Map()
  const { page, calls, setOffline } = await staticPage(browser, source, files)
  try {
    const visit = await staticVisits({ page, calls }, files, nationalWorker)
    await portability(files, async (q, refresh, failure) => {
      await setOffline(!refresh)
      const reply = await visit(q, refresh, undefined, failure)
      const paths = calls.splice(0)
      if (!refresh) assert.deepEqual(paths, [])
      else {
        assert.equal(paths.length, 3)
        assert.equal(paths[0], latest)
        for (const path of paths.slice(1)) assert.match(path, /^\/v1\/objects\/[0-9a-f]{64}$/)
      }
      return reply
    })
  } finally {
    await closeStaticPage(page)
  }
}
