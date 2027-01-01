import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'

// options.js runs against the page and chrome.* as soon as it loads, so stub
// both and load a fresh copy for each test.
let store, page, fetched, loads = 0
const $ = id => document.getElementById(id)

beforeEach(() => {
  store = {}
  page = {}
  fetched = []
  globalThis.chrome = {
    storage: {
      local: {
        get: async keys => Object.fromEntries(keys.filter(k => store[k] !== undefined).map(k => [k, store[k]])),
        set: async values => Object.assign(store, values),
        remove: async key => { delete store[key] },
      },
    },
    permissions: { request: async () => true },
  }
  globalThis.document = {
    createElement: () => ({}),
    getElementById: id => (page[id] ??= {
      value: '', textContent: '', append() {}, addEventListener(type, fn) { this[type] = fn },
    }),
  }
  globalThis.fetch = async (url, init) => {
    fetched.push({ url, key: init.headers.authorization ?? init.headers['x-api-key'] })
    return { ok: true, status: 200 }
  }
})

async function openOptions(saved) {
  Object.assign(store, saved)
  await import(`../extension/options.js?load=${++loads}`)
  await new Promise(resolve => setTimeout(resolve, 5))
}

function pick(provider, { key = '', baseUrl = '' } = {}) {
  $('provider').value = provider
  $('provider').change()
  $('baseUrl').value = baseUrl
  if (provider === 'custom') $('model').value = 'llama3'
  $('key').value = key
}

const ANTHROPIC = { provider: 'anthropic', model: '', apiKey: 'sk-ant-1234' }

test('a saved key is never sent to or saved for another provider', async () => {
  await openOptions(ANTHROPIC)
  for (const provider of ['openai', 'deepseek', 'kimi', 'custom']) {
    pick(provider, { baseUrl: 'https://example.test/v1' })
    await $('verify').click()
    await $('save').click()
    assert.match($('status').textContent, /^Paste a key for .+\. The saved key is for Anthropic\.$/, provider)
  }
  assert.deepEqual(fetched, [])
  assert.deepEqual(store, ANTHROPIC)
})

test('the saved key still works for its own provider', async () => {
  await openOptions(ANTHROPIC)
  pick('openai')
  pick('anthropic')
  await $('verify').click()
  assert.deepEqual(fetched, [{ url: 'https://api.anthropic.com/v1/models', key: 'sk-ant-1234' }])
  $('model').value = 'claude-typed'
  await $('save').click()
  assert.equal(store.model, 'claude-typed')
  assert.equal(store.apiKey, 'sk-ant-1234')
})

test('a pasted key switches provider', async () => {
  await openOptions(ANTHROPIC)
  pick('deepseek', { key: 'sk-d-5678' })
  await $('save').click()
  assert.equal(store.provider, 'deepseek')
  assert.equal(store.apiKey, 'sk-d-5678')
})

test('a custom key stays with its base URL', async () => {
  await openOptions({ provider: 'custom', model: 'llama3', baseUrl: 'https://one.test/v1', apiKey: 'k-one' })
  pick('custom', { baseUrl: 'https://two.test/v1' })
  await $('verify').click()
  assert.deepEqual(fetched, [])
  pick('custom', { baseUrl: 'https://one.test/v1/' })
  await $('verify').click()
  assert.deepEqual(fetched, [{ url: 'https://one.test/v1/models', key: 'Bearer k-one' }])
})

test('with no saved key the old messages stand', async () => {
  await openOptions({})
  await $('verify').click()
  assert.equal($('status').textContent, 'No key to verify.')
  await $('save').click()
  assert.equal($('status').textContent, 'Paste a key first, or use Remove key.')
})
