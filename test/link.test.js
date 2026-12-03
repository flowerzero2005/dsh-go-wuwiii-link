import assert from 'node:assert/strict'
import test from 'node:test'

import { apply, pairingUrl } from '../lib/index.js'

function host(origin = 'http://127.0.0.1:3080') {
  const panel = {}
  const ctx = {
    get(key) {
      if (key === 'webServer') return { getOrigin: () => origin }
      if (key === 'connection') return { authenticatedUrl: base => `${base}?token=abc123` }
    },
    inject(_names, callback) {
      callback({ dshGo: { panel: (id, value) => { panel[id] = value } } })
    },
  }
  return { ctx, panel }
}

test('copies a real local DSH launch address only after user action', () => {
  const { ctx, panel } = host()
  apply(ctx)
  assert.equal(pairingUrl(ctx), 'http://127.0.0.1:3080/?token=abc123')
  assert.doesNotMatch(JSON.stringify(panel['phone-link'].view({}, { locale: 'zh-Hans' })), /abc123/)
  assert.deepEqual(panel['phone-link'].actions.copy({}, { locale: 'zh-Hans' })[0], {
    type: 'copy', text: 'http://127.0.0.1:3080/?token=abc123',
  })
})

test('refuses a remote or malformed launch address', () => {
  assert.throws(() => pairingUrl(host('http://192.168.1.2:3080').ctx), /local/)
  const { ctx } = host()
  ctx.get = key => key === 'webServer'
    ? { getOrigin: () => 'http://127.0.0.1:3080' }
    : { authenticatedUrl: () => 'http://127.0.0.1:3080/' }
  assert.throws(() => pairingUrl(ctx), /valid/)
})

test('keeps the listening port selected by DSH Go', () => {
  assert.equal(pairingUrl(host('http://127.0.0.1:3081').ctx), 'http://127.0.0.1:3081/?token=abc123')
  assert.equal(pairingUrl(host('http://localhost:49152').ctx), 'http://localhost:49152/?token=abc123')
})
