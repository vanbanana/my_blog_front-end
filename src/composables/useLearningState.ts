/**
 * 学习状态管理 Composable
 * 实现状态机：idle → generating_guide → guide_ready → quiz_active → flashcards_active → complete
 */

import { ref, computed } from 'vue'
import type { LearningPhase, Message, Quiz, Flashcard, LearningState } from '@/types/learn'

/**
 * 创建学习状态管理
 */
export function useLearningState() {
  // 状态
  const phase = ref<LearningPhase>('idle')
  const messages = ref<Message[]>([])
  const currentTopic = ref('')
  const guideContent = ref('')
  const quizData = ref<Quiz | null>(null)
  const flashcardData = ref<Flashcard[] | null>(null)
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  // 计算属性
  const state = computed<LearningState>(() => ({
    phase: phase.value,
    messages: messages.value,
    currentTopic: currentTopic.value,
    guideContent: guideContent.value,
    quizData: quizData.value,
    flashcardData: flashcardData.value,
    isLoading: isLoading.value,
    error: error.value,
  }))

  const canSubmit = computed(() => 
    phase.value === 'idle' && !isLoading.value
  )

  const isGenerating = computed(() => 
    ['generating_guide', 'generating_quiz', 'generating_flashcards'].includes(phase.value)
  )

  // 状态转换方法
  function setPhase(newPhase: LearningPhase) {
    phase.value = newPhase
  }

  function setLoading(loading: boolean) {
    isLoading.value = loading
  }

  function setError(err: string | null) {
    error.value = err
  }

  function setTopic(topic: string) {
    currentTopic.value = topic
  }

  function setGuideContent(content: string) {
    guideContent.value = content
  }

  function appendGuideContent(chunk: string) {
    guideContent.value += chunk
  }

  function setQuizData(quiz: Quiz | null) {
    quizData.value = quiz
  }

  function setFlashcardData(cards: Flashcard[] | null) {
    flashcardData.value = cards
  }

  // 消息管理
  function addMessage(message: Omit<Message, 'id' | 'timestamp'>) {
    const newMessage: Message = {
      ...message,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      timestamp: Date.now(),
    }
    messages.value.push(newMessage)
    return newMessage.id
  }

  function updateMessage(id: string, updates: Partial<Message>) {
    const index = messages.value.findIndex(m => m.id === id)
    if (index !== -1) {
      const existingMessage = messages.value[index]
      if (existingMessage) {
        messages.value[index] = { ...existingMessage, ...updates } as Message
      }
    }
  }

  // 重置状态
  function reset() {
    phase.value = 'idle'
    messages.value = []
    currentTopic.value = ''
    guideContent.value = ''
    quizData.value = null
    flashcardData.value = null
    isLoading.value = false
    error.value = null
  }

  // 开始生成学习指南
  function startGeneratingGuide(topic: string) {
    setTopic(topic)
    setPhase('generating_guide')
    setLoading(true)
    setError(null)
    setGuideContent('')
  }

  // 完成学习指南生成
  function completeGuide() {
    setPhase('guide_ready')
    setLoading(false)
  }

  // 开始生成测验
  function startGeneratingQuiz() {
    setPhase('generating_quiz')
    setLoading(true)
    setError(null)
  }

  // 完成测验生成
  function completeQuizGeneration(quiz: Quiz) {
    setQuizData(quiz)
    setPhase('quiz_active')
    setLoading(false)
  }

  // 完成测验
  function completeQuiz() {
    setPhase('quiz_complete')
  }

  // 开始生成闪卡
  function startGeneratingFlashcards() {
    setPhase('generating_flashcards')
    setLoading(true)
    setError(null)
  }

  // 完成闪卡生成
  function completeFlashcardGeneration(cards: Flashcard[]) {
    setFlashcardData(cards)
    setPhase('flashcards_active')
    setLoading(false)
  }

  // 完成所有学习
  function completeLearning() {
    setPhase('complete')
  }

  return {
    // 状态
    state,
    phase,
    messages,
    currentTopic,
    guideContent,
    quizData,
    flashcardData,
    isLoading,
    error,
    
    // 计算属性
    canSubmit,
    isGenerating,
    
    // 方法
    setPhase,
    setLoading,
    setError,
    setTopic,
    setGuideContent,
    appendGuideContent,
    setQuizData,
    setFlashcardData,
    addMessage,
    updateMessage,
    reset,
    
    // 流程方法
    startGeneratingGuide,
    completeGuide,
    startGeneratingQuiz,
    completeQuizGeneration,
    completeQuiz,
    startGeneratingFlashcards,
    completeFlashcardGeneration,
    completeLearning,
  }
}

export type UseLearningStateReturn = ReturnType<typeof useLearningState>
