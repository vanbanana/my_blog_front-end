// LLM 配置文件
// 支持 OpenAI 兼容 API 格式（包括 DeepSeek、本地模型等）

import { ref } from 'vue'

export interface LLMConfig {
  provider: 'openai' | 'deepseek' | 'local' | 'zhipu'
  apiKey: string
  baseUrl: string
  model: string
  maxTokens?: number
  temperature?: number
}

export interface ModelOption {
  id: string
  name: string
  description: string
}

// 可用模型列表
export const availableModels: ModelOption[] = [
  { id: 'glm-4-flash', name: 'GLM-4 Flash', description: '快速响应，免费' },
  { id: 'glm-4-air', name: 'GLM-4 Air', description: '平衡性能' },
  { id: 'glm-4-plus', name: 'GLM-4 Plus', description: '高性能' },
  { id: 'glm-4', name: 'GLM-4', description: '标准版' },
]

function getEnvValue(envKey: string): string {
  const value = import.meta.env[envKey]
  if (!value) {
    console.warn(`Environment variable ${envKey} is not set`)
    return ''
  }
  return value
}

// 当前选中的模型（响应式）
export const currentModel = ref('glm-4-flash')

export const llmConfig: LLMConfig = {
  provider: 'zhipu',
  apiKey: 'VITE_LLM_API_KEY',
  baseUrl: getEnvValue('VITE_LLM_BASE_URL') || 'https://open.bigmodel.cn/api/paas/v4',
  model: 'glm-4-flash',
  maxTokens: 4096,
  temperature: 0.7,
}

export function getApiKey(): string {
  return getEnvValue(llmConfig.apiKey)
}

export function getCurrentModel(): string {
  return currentModel.value
}

export function setCurrentModel(model: string) {
  currentModel.value = model
  llmConfig.model = model
}

export function isValidConfig(config: Partial<LLMConfig>): config is LLMConfig {
  return (
    typeof config.provider === 'string' &&
    typeof config.apiKey === 'string' &&
    typeof config.baseUrl === 'string' &&
    typeof config.model === 'string'
  )
}
