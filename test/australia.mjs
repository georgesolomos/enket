import assert from 'node:assert/strict'
import { australianEdition } from './fixtures/australia.ts'
import { journeys } from './helpers/australian-journeys.ts'
import { staticPage, staticVisits, latest } from './static-refresh.mjs'

export async function checkAustralia(browser, source) {
  const files = await australianEdition()
  const { page, calls, setOffline } = await staticPage(browser, source, files)
  const visit = await staticVisits(page, files)
  let last
  try {
    for (const journey of journeys) {
      await journey
        .run(async (q, choice) => {
          const route = JSON.stringify([q.home.postcode, choice])
          const refresh = last !== route
          if (refresh) await setOffline(false)
          const reply = await visit(q, refresh, choice)
          if (refresh) {
            const expected = [latest, '/v1/objects/' + reply.snapshot]
            if (reply.route.status === 'available')
              expected.push('/v1/objects/' + reply.route.sha256)
            assert.deepEqual(calls.splice(0), expected)
            await setOffline(true)
            last = route
          } else assert.deepEqual(calls, [])
          return reply
        })
        .catch((cause) => {
          throw Error(journey.name, { cause })
        })
    }
  } finally {
    await page.close()
  }
  console.log(
    journeys.length,
    'independent Australian journeys checked against the worker and Node.',
  )
}
