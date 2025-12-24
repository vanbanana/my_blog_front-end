/**
 * 验证工具函数
 * 用于 LLM 输出的 JSON Schema 验证和输入验证
 */

import type { Quiz, Flashcard, FlashcardResponse } from '@/types/learn'

/**
 * 验证结果接口
 */
export interface ValidationResult {
  valid: boolean
  errors: string[]
}

/**
 * 检查输入是否为空白字符串
 * 空白字符串包括：空字符串、仅包含空格、制表符、换行符等
 * @param input 输入字符串
 * @returns 如果是空白字符串返回 true
 */
export function isBlankString(input: string): boolean {
  if (typeof input !== 'string') {
    return true
  }
  return input.trim().length === 0
}

/**
 * 验证输入是否有效（非空白）
 * @param input 输入字符串
 * @returns 如果输入有效返回 true
 */
export function isValidInput(input: string): boolean {
  return !isBlankString(input)
}

/**
 * 验证单个测验问题
 * @param question 测验问题对象
 * @returns 验证结果
 */
export function validateQuizQuestion(question: unknown): ValidationResult {
  const errors: string[] = []
  
  if (!question || typeof question !== 'object') {
    return { valid: false, errors: ['Question must be an object'] }
  }

  const q = question as Record<string, unknown>

  // 验证 id
  if (typeof q.id !== 'number') {
    errors.push('Question id must be a number')
  }

  // 验证 question 字段
  if (typeof q.question !== 'string' || q.question.trim().length === 0) {
    errors.push('Question text must be a non-empty string')
  }


  // 验证 options - 必须是包含 4 个字符串的数组
  if (!Array.isArray(q.options)) {
    errors.push('Options must be an array')
  } else if (q.options.length !== 4) {
    errors.push(`Options must contain exactly 4 items, got ${q.options.length}`)
  } else {
    const invalidOptions = q.options.filter((opt: unknown) => typeof opt !== 'string' || (opt as string).trim().length === 0)
    if (invalidOptions.length > 0) {
      errors.push('All options must be non-empty strings')
    }
  }

  // 验证 correctIndex - 必须是 0-3 之间的数字
  if (typeof q.correctIndex !== 'number') {
    errors.push('correctIndex must be a number')
  } else if (q.correctIndex < 0 || q.correctIndex > 3) {
    errors.push(`correctIndex must be between 0 and 3, got ${q.correctIndex}`)
  }

  // 验证 explanation
  if (typeof q.explanation !== 'string' || q.explanation.trim().length === 0) {
    errors.push('Explanation must be a non-empty string')
  }

  return { valid: errors.length === 0, errors }
}

/**
 * 验证 Quiz 数据结构
 * @param data 待验证的数据
 * @returns 验证结果
 */
export function validateQuiz(data: unknown): ValidationResult {
  const errors: string[] = []

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Quiz data must be an object'] }
  }

  const quiz = data as Record<string, unknown>

  // 验证 topic
  if (typeof quiz.topic !== 'string' || quiz.topic.trim().length === 0) {
    errors.push('Quiz topic must be a non-empty string')
  }

  // 验证 questions 数组
  if (!Array.isArray(quiz.questions)) {
    errors.push('Questions must be an array')
  } else {
    // 验证数组长度 (3-5 题)
    if (quiz.questions.length < 3 || quiz.questions.length > 5) {
      errors.push(`Questions array must contain 3-5 items, got ${quiz.questions.length}`)
    }

    // 验证每个问题
    quiz.questions.forEach((question: unknown, index: number) => {
      const questionResult = validateQuizQuestion(question)
      if (!questionResult.valid) {
        errors.push(`Question ${index + 1}: ${questionResult.errors.join(', ')}`)
      }
    })
  }

  return { valid: errors.length === 0, errors }
}

/**
 * 解析并验证 Quiz JSON
 * @param jsonString JSON 字符串
 * @returns 验证后的 Quiz 对象
 * @throws Error 如果 JSON 无效或不符合 Schema
 */
export function parseAndValidateQuiz(jsonString: string): Quiz {
  let data: unknown
  
  try {
    data = JSON.parse(jsonString)
  } catch {
    throw new Error('Invalid JSON format')
  }

  const result = validateQuiz(data)
  if (!result.valid) {
    throw new Error(`Quiz validation failed: ${result.errors.join('; ')}`)
  }

  return data as Quiz
}


/**
 * 验证单个闪卡
 * @param card 闪卡对象
 * @returns 验证结果
 */
export function validateFlashcard(card: unknown): ValidationResult {
  const errors: string[] = []

  if (!card || typeof card !== 'object') {
    return { valid: false, errors: ['Flashcard must be an object'] }
  }

  const c = card as Record<string, unknown>

  // 验证 id
  if (typeof c.id !== 'number') {
    errors.push('Flashcard id must be a number')
  }

  // 验证 front
  if (typeof c.front !== 'string' || c.front.trim().length === 0) {
    errors.push('Flashcard front must be a non-empty string')
  }

  // 验证 back
  if (typeof c.back !== 'string' || c.back.trim().length === 0) {
    errors.push('Flashcard back must be a non-empty string')
  }

  return { valid: errors.length === 0, errors }
}

/**
 * 验证 Flashcard 响应数据结构
 * @param data 待验证的数据
 * @returns 验证结果
 */
export function validateFlashcardResponse(data: unknown): ValidationResult {
  const errors: string[] = []

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Flashcard response must be an object'] }
  }

  const response = data as Record<string, unknown>

  // 验证 cards 数组
  if (!Array.isArray(response.cards)) {
    errors.push('Cards must be an array')
  } else {
    // 验证数组长度 (5-10 张卡片)
    if (response.cards.length < 5 || response.cards.length > 10) {
      errors.push(`Cards array must contain 5-10 items, got ${response.cards.length}`)
    }

    // 验证每张卡片
    response.cards.forEach((card: unknown, index: number) => {
      const cardResult = validateFlashcard(card)
      if (!cardResult.valid) {
        errors.push(`Card ${index + 1}: ${cardResult.errors.join(', ')}`)
      }
    })
  }

  return { valid: errors.length === 0, errors }
}

/**
 * 解析并验证 Flashcard JSON
 * @param jsonString JSON 字符串
 * @returns 验证后的 Flashcard 数组
 * @throws Error 如果 JSON 无效或不符合 Schema
 */
export function parseAndValidateFlashcards(jsonString: string): Flashcard[] {
  let data: unknown
  
  try {
    data = JSON.parse(jsonString)
  } catch {
    throw new Error('Invalid JSON format')
  }

  const result = validateFlashcardResponse(data)
  if (!result.valid) {
    throw new Error(`Flashcard validation failed: ${result.errors.join('; ')}`)
  }

  return (data as FlashcardResponse).cards
}

/**
 * 安全解析 JSON，返回 null 而非抛出错误
 * @param jsonString JSON 字符串
 * @returns 解析后的对象或 null
 */
export function safeParseJSON<T>(jsonString: string): T | null {
  try {
    return JSON.parse(jsonString) as T
  } catch {
    return null
  }
}
