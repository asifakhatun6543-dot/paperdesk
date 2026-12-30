// Local AI provider configuration template (add your API keys manually here).
export const aiProviders = [
  {
    name: 'groq',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    key: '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',
    textModel: 'llama-3.3-70b-versatile',
    visionModel: 'meta-llama/llama-4-scout-17b-16e-instruct'
  },
  {
    name: 'openrouter-1',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    key: 'sk-orca-OXRL4QP8bNP7qYHBoAVz2aCArer6KBxKfJTDw0jx6cH',
    textModel: 'openrouter/auto',
    visionModel: 'openrouter/auto',
    headers: { 'HTTP-Referer': 'https://pdfwithlove.in', 'X-Title': 'PDFWITHLOVE' }
  },
  {
    name: 'openrouter-2',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    key: 'sk-Bkr5U1PWggR5NLpBvv7lcrC6ahBvZhRYOQenkg1bVNrjeTmQ',
    textModel: 'openrouter/auto',
    visionModel: 'openrouter/auto',
    headers: { 'HTTP-Referer': 'https://pdfwithlove.in', 'X-Title': 'PDFWITHLOVE' }
  },
  {
    name: 'mistral-1',
    endpoint: 'https://api.mistral.ai/v1/chat/completions',
    key: 'mstrl_qRV903RDMPpSVRbOGiT9wCkPX9doTITH_1UGl8D',
    textModel: 'mistral-small-latest',
    visionModel: 'pixtral-12b-2409'
  },
  {
    name: 'nvidia-1',
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
    key: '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',
    textModel: 'meta/llama-3.1-70b-instruct',
    visionModel: 'meta/llama-3.2-11b-vision-instruct'
  },
  {
    name: 'openai-1',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    key: '',
    textModel: 'gpt-4o-mini',
    visionModel: 'gpt-4o-mini'
  }
]
