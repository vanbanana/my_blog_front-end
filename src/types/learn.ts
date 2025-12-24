// AI 学习助手类型定义

/**
 * 学习阶段状态
 */
export type LearningPhase =
  | 'idle'                    // 空闲
  | 'generating_guide'        // 生成指南中
  | 'guide_ready'             // 指南就绪
  | 'generating_quiz'         // 生成测验中
  | 'quiz_active'             // 测验进行中
  | 'quiz_complete'           // 测验完成
  | 'generating_flashcards'   // 生成闪卡中
  | 'flashcards_active'       // 闪卡进行中
  | 'complete'                // 完成

/**
 * 聊天消息
 */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/**
 * UI 消息（用于界面显示）
 */
export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  isStreaming?: boolean
}

/**
 * 测验问题
 */
export interface QuizQuestion {
  id: number
  question: string
  options: string[]        // 4 个选项
  correctIndex: number     // 正确答案索引 (0-3)
  explanation: string      // 答案解释
}

/**
 * 测验数据
 */
export interface Quiz {
  topic: string
  questions: QuizQuestion[]
}

/**
 * 测验结果
 */
export interface QuizResult {
  totalQuestions: number
  correctCount: number
  wrongQuestions: QuizQuestion[]  // 答错的题目，用于生成闪卡
}


/**
 * 闪卡数据
 */
export interface Flashcard {
  id: number
  front: string    // 正面：问题/概念
  back: string     // 背面：答案/解释
}

/**
 * 闪卡响应数据（LLM 返回格式）
 */
export interface FlashcardResponse {
  cards: Flashcard[]
}

/**
 * 学习状态
 */
export interface LearningState {
  phase: LearningPhase
  messages: Message[]
  currentTopic: string
  guideContent: string
  quizData: Quiz | null
  flashcardData: Flashcard[] | null
  isLoading: boolean
  error: string | null
}

/**
 * JSON Schema 类型（用于 LLM 结构化输出验证）
 */
export interface JSONSchema {
  type: string
  properties?: Record<string, JSONSchema>
  items?: JSONSchema
  required?: string[]
  minItems?: number
  maxItems?: number
  minimum?: number
  maximum?: number
}
