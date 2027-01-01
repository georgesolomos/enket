// Only a local USB forward to regular Android Chrome. Use one new tab, never
// enumerate existing targets or change profile, cache or context settings.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { browserBundle } from '../helpers/bundle.ts'
import { checkNational } from '../worker/static-national.mjs'
import { benchmark, heapSamples } from './static.mjs'

const origin = 'https://enket.invalid'
const html =
  '<!doctype html><meta name="viewport" content="width=device-width"><link rel="icon" href="data:,"><title>Enket</title><style>body{font:20px system-ui;margin:2rem;background:#f4faf7;color:#143d34}</style><h2>Enket</h2>Checking local battery comparisons…'

async function connect(port) {
  assert.match(port, /^[1-9]\d{0,4}$/)
  const host = '127.0.0.1:' + port
  const response = await fetch('http://' + host + '/json/version', { redirect: 'error' })
  const info = await response.json()
  assert.equal(info['Android-Package'], 'com.android.chrome')
  console.log(info.Browser)
  const endpoint = new URL(info.webSocketDebuggerUrl)
  assert.equal(endpoint.origin, 'ws://' + host)
  const socket = new WebSocket(endpoint)
  await once(socket, 'open')
  const pending = new Map()
  let id = 0
  function send(method, params = {}, sessionId) {
    const call = ++id
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Timeout ' + method)), 30000)
      pending.set(call, (reply) => {
        clearTimeout(timer)
        pending.delete(call)
        if (reply.error) reject(Error(method + ' ' + reply.error.message))
        else resolve(reply.result)
      })
      socket.send(JSON.stringify({ id: call, method, params, sessionId }))
    })
  }
  const cdp = { send, close: () => socket.close() }
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) pending.get(message.id)?.(message)
    else cdp.event?.(message)
  }
  return cdp
}

function intercept(cdp, source, responses, calls) {
  const bodies = new Map([
    ['/', ['text/html', html]],
    ['/worker.js', ['text/javascript', source]],
  ])
  for (const [path, value] of responses) bodies.set(path, ['application/json', value])
  return async ({ requestId, request }, session, offline) => {
    const path = request.url.slice(origin.length)
    const headers = Object.keys(request.headers).map((k) => k.toLowerCase())
    const valid =
      request.url.startsWith(origin + '/') &&
      request.method === 'GET' &&
      !request.postData &&
      !headers.includes('cookie')
    const file = path !== '/' && path !== '/worker.js'
    if (file) calls.push(valid && !headers.includes('referer') ? path : 'unexpected')
    if (offline || !valid || (file && !responses.has(path)))
      return cdp.send(
        'Fetch.failRequest',
        { requestId, errorReason: 'InternetDisconnected' },
        session,
      )
    const [type, text] = bodies.get(path)
    return cdp.send(
      'Fetch.fulfillRequest',
      {
        requestId,
        responseCode: 200,
        responseHeaders: [
          { name: 'Content-Type', value: type + '; charset=utf-8' },
          { name: 'Cache-Control', value: 'no-store' },
        ],
        body: Buffer.from(text).toString('base64'),
      },
      session,
    )
  }
}

async function tab(cdp, targetId) {
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true })
  const send = (method, params) => cdp.send(method, params, sessionId)
  let worker, serve, loaded, failure
  cdp.event = ({ method, params, sessionId: from }) => {
    if (from !== sessionId) return
    if (method === 'Page.loadEventFired') loaded?.()
    if (method === 'Target.attachedToTarget' && params.targetInfo.type === 'worker') {
      worker = params.sessionId
      cdp.send('Runtime.runIfWaitingForDebugger', {}, worker).catch((e) => {
        failure = e
      })
    }
    if (method === 'Fetch.requestPaused')
      serve(params, from).catch((e) => {
        failure = e
      })
  }
  await send('Page.enable')
  await send('Fetch.enable')
  await send('Target.setAutoAttach', {
    autoAttach: true,
    waitForDebuggerOnStart: true,
    flatten: true,
    filter: [{ type: 'worker' }],
  })
  async function evaluate(fn, arg) {
    if (failure) throw failure
    const expression = '(' + fn.toString() + ')(' + JSON.stringify(arg) + ')'
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (exceptionDetails)
      throw Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  let viewport
  return async function open(_, source, responses) {
    let offline = false
    const calls = []
    worker = undefined
    const respond = intercept(cdp, source, responses, calls)
    serve = (request, session) => respond(request, session, offline)
    const ready = Promise.withResolvers()
    loaded = ready.resolve
    const timer = setTimeout(() => ready.reject(Error('Page load timeout')), 15000)
    try {
      const [{ errorText }] = await Promise.all([
        send('Page.navigate', { url: origin + '/' }),
        ready.promise,
      ])
      if (errorText) throw Error(errorText)
    } finally {
      clearTimeout(timer)
    }
    const view = await evaluate(() => [
      location.origin,
      document.visibilityState,
      innerWidth,
      innerHeight,
      devicePixelRatio,
    ])
    assert.equal(view[0], origin)
    if (!viewport) {
      viewport = view
      console.log('Page', view.slice(1))
    }
    assert.deepEqual(view.slice(2), viewport.slice(2), 'Display changed during measurement')
    assert.equal(view[1], 'visible', 'Keep Chrome visible')
    const page = {
      evaluate,
      close: async () => {
        if (failure) throw failure
      },
    }
    return {
      page,
      calls,
      setOffline: (value) => {
        offline = value
      },
      readHeap: () => {
        assert.ok(worker, 'Missing dedicated worker')
        return heapSamples(page, { send }, (method) => cdp.send(method, {}, worker))
      },
    }
  }
}

const cdp = await connect(process.argv[2])
let targetId
try {
  const { text } = await browserBundle('test/worker/region-worker.mjs')
  targetId = (await cdp.send('Target.createTarget', { url: 'about:blank' })).targetId
  const open = await tab(cdp, targetId)
  await checkNational(null, text, { joined: true, profiles: [undefined], open })
  await benchmark(null, [['Android Chrome', undefined]], open)
} finally {
  try {
    if (targetId) await cdp.send('Target.closeTarget', { targetId })
  } finally {
    cdp.close()
  }
}
