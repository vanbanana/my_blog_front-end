/**
 * LLM Service - 封装 LLM API 调用
 * 支持 OpenAI 兼容 API 格式（包括 DeepSeek、本地模型等）
 */

import { llmConfig, getApiKey, getCurrentModel } from '@/config/llm.config'
import type { ChatMessage, JSONSchema } from '@/types/learn'

/**
 * LLM 服务错误类型
 */
export type LLMErrorCode = 'NETWORK_ERROR' | 'API_ERROR' | 'PARSE_ERROR' | 'VALIDATION_ERROR' | 'TIMEOUT_ERROR'

/**
 * LLM 服务错误接口
 */
export interface LLMServiceError {
  name: 'LLMServiceError'
  message: string
  code: LLMErrorCode
  statusCode?: number
}

/**
 * 创建 LLM 服务错误
 */
export function createLLMError(
  message: string,
  code: LLMErrorCode,
  statusCode?: number
): LLMServiceError {
  return {
    name: 'LLMServiceError',
    message,
    code,
    statusCode,
  }
}

/**
 * 检查是否为 LLM 服务错误
 */
export function isLLMServiceError(error: unknown): error is LLMServiceError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as LLMServiceError).name === 'LLMServiceError'
  )
}

/**
 * OpenAI 兼容 API 响应格式
 */
interface OpenAIResponse {
  id: string
  object: string
  created: number
  model: string
  choices: {
    index: number
    message: {
      role: string
      content: string
    }
    finish_reason: string
  }[]
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

/**
 * 流式响应 chunk 格式
 */
interface StreamChunk {
  id: string
  object: string
  created: number
  model: string
  choices: {
    index: number
    delta: {
      role?: string
      content?: string
    }
    finish_reason: string | null
  }[]
}


/**
 * 构建请求头
 */
function buildHeaders(): HeadersInit {
  const apiKey = getApiKey()
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
  }
}

/**
 * 构建 API URL
 */
function buildUrl(endpoint: string): string {
  const baseUrl = llmConfig.baseUrl.replace(/\/$/, '')
  return `${baseUrl}${endpoint}`
}

/**
 * 流式聊天 - 用于学习指南生成
 * @param messages 聊天消息数组
 * @param onChunk 每次收到 chunk 时的回调
 * @param onComplete 完成时的回调
 */
export async function streamChat(
  messages: ChatMessage[],
  onChunk: (chunk: string) => void,
  onComplete: () => void
): Promise<void> {
  const url = buildUrl('/chat/completions')
  
  const body = {
    model: getCurrentModel(),
    messages,
    max_tokens: llmConfig.maxTokens,
    temperature: llmConfig.temperature,
    stream: true,
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw createLLMError(
        `API request failed: ${errorText}`,
        'API_ERROR',
        response.status
      )
    }

    const reader = response.body?.getReader()
    if (!reader) {
      throw createLLMError('Response body is not readable', 'NETWORK_ERROR')
    }

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      
      if (done) {
        onComplete()
        break
      }

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmedLine = line.trim()
        if (!trimmedLine || trimmedLine === 'data: [DONE]') continue
        
        if (trimmedLine.startsWith('data: ')) {
          try {
            const jsonStr = trimmedLine.slice(6)
            const chunk: StreamChunk = JSON.parse(jsonStr)
            const content = chunk.choices[0]?.delta?.content
            if (content) {
              onChunk(content)
            }
          } catch {
            // 忽略解析错误，继续处理下一行
          }
        }
      }
    }
  } catch (error) {
    if (isLLMServiceError(error)) {
      throw error
    }
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw createLLMError('Network error: Unable to connect to API', 'NETWORK_ERROR')
    }
    throw createLLMError(
      `Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'NETWORK_ERROR'
    )
  }
}


/**
 * 生成结构化 JSON - 用于测验和闪卡
 * @param messages 聊天消息数组
 * @param schema JSON Schema（用于验证，可选）
 * @returns 解析后的 JSON 对象
 */
export async function generateJSON<T>(
  messages: ChatMessage[],
  _schema?: JSONSchema
): Promise<T> {
  const url = buildUrl('/chat/completions')
  
  // 添加 JSON 格式要求到 system prompt
  const systemMessage = messages.find(m => m.role === 'system')
  const jsonInstruction = '\n\nIMPORTANT: You MUST respond with valid JSON only. Do not include any text before or after the JSON object. Do not use markdown code blocks.'
  
  const enhancedMessages = messages.map(m => {
    if (m.role === 'system') {
      return { ...m, content: m.content + jsonInstruction }
    }
    return m
  })

  // 如果没有 system message，添加一个
  if (!systemMessage) {
    enhancedMessages.unshift({
      role: 'system',
      content: 'You are a helpful assistant that responds only in valid JSON format.' + jsonInstruction
    })
  }

  const body = {
    model: getCurrentModel(),
    messages: enhancedMessages,
    max_tokens: llmConfig.maxTokens,
    temperature: llmConfig.temperature,
    stream: false,
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw createLLMError(
        `API request failed: ${errorText}`,
        'API_ERROR',
        response.status
      )
    }

    const data: OpenAIResponse = await response.json()
    const content = data.choices[0]?.message?.content

    if (!content) {
      throw createLLMError('Empty response from LLM', 'PARSE_ERROR')
    }

    // 尝试解析 JSON
    const parsed = parseJSONResponse<T>(content)
    
    return parsed
  } catch (error) {
    if (isLLMServiceError(error)) {
      throw error
    }
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw createLLMError('Network error: Unable to connect to API', 'NETWORK_ERROR')
    }
    throw createLLMError(
      `Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'NETWORK_ERROR'
    )
  }
}

/**
 * 解析 JSON 响应
 * 处理可能包含 markdown 代码块的情况
 */
export function parseJSONResponse<T>(content: string): T {
  let jsonStr = content.trim()
  
  // 移除可能的 markdown 代码块
  if (jsonStr.startsWith('```json')) {
    jsonStr = jsonStr.slice(7)
  } else if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.slice(3)
  }
  
  if (jsonStr.endsWith('```')) {
    jsonStr = jsonStr.slice(0, -3)
  }
  
  jsonStr = jsonStr.trim()

  try {
    return JSON.parse(jsonStr) as T
  } catch {
    throw createLLMError(
      'Failed to parse JSON response from LLM',
      'PARSE_ERROR'
    )
  }
}

/**
 * LLM Service 对象 - 提供统一的服务接口
 */
export const LLMService = {
  streamChat,
  generateJSON,
  parseJSONResponse,
}

export default LLMService
