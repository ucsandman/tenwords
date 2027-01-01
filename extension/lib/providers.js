// Provider registry and transport. Two dialects cover every preset:
// "anthropic" (POST {baseUrl}/messages, x-api-key) and "openai"
// (POST {baseUrl}/chat/completions, Bearer). summarizer.js shapes the request
// body and reads the response per dialect, so the exactly-ten-words
// enforcement wraps every provider identically.

// retiredModels: earlier defaults the provider has shut down. The options page
// saves the model name it shows, so people who never picked a model still have
// these stored. defaultParams: request settings for the default model only,
// because a model someone typed in may refuse them.
export const PROVIDERS = {
  anthropic: {
    label: 'Anthropic',
    dialect: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-haiku-4-5-20251001',
    tokenParam: 'max_tokens',
    keyVar: 'ANTHROPIC_API_KEY',
  },
  openai: {
    label: 'OpenAI',
    dialect: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-6-luna',
    retiredModels: ['gpt-5-mini', 'gpt-5-mini-2025-08-07'],
    tokenParam: 'max_completion_tokens',
    keyVar: 'OPENAI_API_KEY',
  },
  deepseek: {
    label: 'DeepSeek',
    dialect: 'openai',
    baseUrl: 'https://api.deepseek.com',
    defaultModel: 'deepseek-flash',
    retiredModels: ['deepseek-chat'],
    // It thinks by default, which is slow and spends the token cap.
    defaultParams: { thinking: { type: 'disabled' } },
    tokenParam: 'max_tokens',
    keyVar: 'DEEPSEEK_API_KEY',
  },
  kimi: {
    label: 'Kimi',
    dialect: 'openai',
    baseUrl: 'https://api.moonshot.ai/v1',
    defaultModel: 'kimi-k3.2-flash',
    retiredModels: ['kimi-k2-0905-preview'],
    // It always thinks, at full effort unless told otherwise.
    defaultParams: { reasoning_effort: 'low' },
    tokenParam: 'max_completion_tokens',
    keyVar: 'MOONSHOT_API_KEY',
  },
  custom: {
    label: 'Custom',
    dialect: 'openai',
    baseUrl: '',
    defaultModel: '',
    tokenParam: 'max_tokens',
    keyVar: 'PROVIDER_API_KEY',
  },
}

export const DEFAULT_PROVIDER = 'anthropic'
export const PROVIDER_IDS = Object.keys(PROVIDERS)

// The model to call: what was chosen, or the preset default when nothing was
// chosen or the choice is an earlier default the provider has shut down.
export function currentModel(id, model = '') {
  const name = model.trim()
  const { defaultModel, retiredModels = [] } = PROVIDERS[id]
  return !name || retiredModels.includes(name) ? defaultModel : name
}

// Turns loose settings (env vars or extension storage) into one config object.
// Throws with the exact field to fix rather than guessing a fallback.
export function resolveProvider({ provider, model, baseUrl, apiKey } = {}) {
  const id = (provider || DEFAULT_PROVIDER).trim().toLowerCase()
  const preset = PROVIDERS[id]
  if (!preset) {
    throw new Error(`unknown provider "${id}" — use one of: ${PROVIDER_IDS.join(', ')}`)
  }
  const url = (id === 'custom' ? (baseUrl || '') : preset.baseUrl).trim().replace(/\/+$/, '')
  if (!url) {
    throw new Error('provider "custom" needs a base URL (BASE_URL in .env, or the Base URL field in options)')
  }
  const name = currentModel(id, model || '')
  if (!name) {
    throw new Error('provider "custom" needs a model name (MODEL in .env, or the Model field in options)')
  }
  return {
    provider: id,
    label: preset.label,
    dialect: preset.dialect,
    keyVar: preset.keyVar,
    tokenParam: preset.tokenParam,
    baseUrl: url,
    model: name,
    params: name === preset.defaultModel ? { ...preset.defaultParams } : {},
    apiKey: apiKey || '',
  }
}

export function authHeaders(config) {
  if (config.dialect === 'anthropic') {
    return {
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    }
  }
  return { authorization: `Bearer ${config.apiKey}` }
}

function endpoint(config) {
  return config.dialect === 'anthropic'
    ? `${config.baseUrl}/messages`
    : `${config.baseUrl}/chat/completions`
}

// The transport summarizer.js expects: messages.create(body) posts body to the
// provider and returns the parsed JSON response. keyHelp is appended to auth
// errors so each surface can say where to fix the key.
export function createClient(config, { fetch: fetchImpl, keyHelp = '' } = {}) {
  const send = fetchImpl || ((...args) => globalThis.fetch(...args))
  return {
    dialect: config.dialect,
    model: config.model,
    tokenParam: config.tokenParam,
    params: config.params,
    messages: {
      create: async body => {
        const res = await send(endpoint(config), {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...authHeaders(config) },
          body: JSON.stringify(body),
        })
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            throw new Error(`invalid ${config.label} API key${keyHelp}`)
          }
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error?.message || `${config.label} API error ${res.status}`)
        }
        return res.json()
      },
    },
  }
}
