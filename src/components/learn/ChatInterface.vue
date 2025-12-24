<script setup lang="ts">
/**
 * ChatInterface - AI 学习助手主容器组件
 * 简洁现代的聊天界面设计
 */
import { ref, nextTick, provide, computed } from 'vue'
import { useLearningState } from '@/composables/useLearningState'
import InputArea from './InputArea.vue'
import MessageItem from './MessageItem.vue'
import ArtifactContainer from './ArtifactContainer.vue'
import PaymentModal from './PaymentModal.vue'
import { streamChat, generateJSON, isLLMServiceError } from '@/services/llm.service'
import { parseAndValidateQuiz, parseAndValidateFlashcards } from '@/utils/validation'
import { isAuthenticated, logout } from '@/services/auth.service'
import type { ChatMessage, Quiz, QuizResult, Message } from '@/types/learn'

type AppMode = 'learn' | 'chat'

const learningState = useLearningState()
provide('learningState', learningState)

const currentMode = ref<AppMode>('learn')
const chatMessages = ref<Message[]>([])
const chatLoading = ref(false)
const showPaymentModal = ref(false)
const messagesContainer = ref<HTMLElement | null>(null)

const canUseFeature = computed(() => isAuthenticated.value)

async function scrollToBottom() {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

function switchMode(mode: AppMode) {
  currentMode.value = mode
}

function handleAuthenticated() {
  showPaymentModal.value = false
}

function handleLogout() {
  logout()
}

// ========== 学习模式逻辑 ==========
async function handleLearnSubmit(topic: string) {
  if (!canUseFeature.value) {
    showPaymentModal.value = true
    return
  }

  learningState.addMessage({ role: 'user', content: topic })
  learningState.startGeneratingGuide(topic)
  
  const aiMsgId = learningState.addMessage({ 
    role: 'assistant', 
    content: '', 
    isStreaming: true 
  })
  
  await scrollToBottom()
  
  const systemPrompt = `你是一个专业的学习助手。用户想要学习"${topic}"。
请生成一份结构化的学习指南，包含以下内容：

## 核心概念
列出3-5个该主题的核心概念，每个概念用一句话描述。

## 前置知识
列出学习该主题需要的前置知识点。

## 学习路线图
提供一个分阶段的学习路线，包含3-4个阶段。

请使用 Markdown 格式输出。`

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `请为我生成关于"${topic}"的学习指南` }
  ]

  try {
    await streamChat(
      messages,
      (chunk) => {
        learningState.appendGuideContent(chunk)
        learningState.updateMessage(aiMsgId, { 
          content: learningState.guideContent.value 
        })
        scrollToBottom()
      },
      () => {
        learningState.updateMessage(aiMsgId, { isStreaming: false })
        learningState.completeGuide()
      }
    )
  } catch (error) {
    const errorMsg = isLLMServiceError(error) ? error.message : '生成学习指南时发生错误'
    learningState.setError(errorMsg)
    learningState.updateMessage(aiMsgId, { 
      content: errorMsg, 
      isStreaming: false 
    })
    learningState.setLoading(false)
  }
}

// ========== 对话模式逻辑 ==========
async function handleChatSubmit(message: string) {
  if (!canUseFeature.value) {
    showPaymentModal.value = true
    return
  }
  
  if (chatLoading.value) return

  const timestamp = Date.now()
  const randomId = Math.random().toString(36).slice(2, 9)
  
  const userMsg: Message = {
    id: `user-${timestamp}-${randomId}`,
    role: 'user',
    content: message,
    timestamp
  }
  chatMessages.value.push(userMsg)
  
  const aiMsgId = `ai-${timestamp}-${randomId}`
  const aiMsg: Message = {
    id: aiMsgId,
    role: 'assistant',
    content: '',
    timestamp: timestamp + 1,
    isStreaming: true
  }
  chatMessages.value.push(aiMsg)
  
  chatLoading.value = true
  await scrollToBottom()

  const history: ChatMessage[] = [
    { role: 'system', content: '你是一个友好、专业的 AI 助手。请用中文回答用户的问题，回答要简洁明了。' },
    ...chatMessages.value.slice(0, -1).map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content
    }))
  ]

  try {
    let fullContent = ''
    await streamChat(
      history,
      (chunk) => {
        fullContent += chunk
        const idx = chatMessages.value.findIndex(m => m.id === aiMsgId)
        if (idx !== -1) {
          const msg = chatMessages.value[idx]
          if (msg) msg.content = fullContent
        }
        scrollToBottom()
      },
      () => {
        const idx = chatMessages.value.findIndex(m => m.id === aiMsgId)
        if (idx !== -1) {
          const msg = chatMessages.value[idx]
          if (msg) msg.isStreaming = false
        }
        chatLoading.value = false
      }
    )
  } catch (error) {
    const errorMsg = isLLMServiceError(error) ? error.message : '发生错误'
    const idx = chatMessages.value.findIndex(m => m.id === aiMsgId)
    if (idx !== -1) {
      const msg = chatMessages.value[idx]
      if (msg) {
        msg.content = errorMsg
        msg.isStreaming = false
      }
    }
    chatLoading.value = false
  }
}

function clearChat() {
  chatMessages.value = []
}

// ========== 学习模式其他方法 ==========
async function handleRegenerate() {
  if (!learningState.currentTopic.value) return
  
  learningState.setGuideContent('')
  learningState.setPhase('generating_guide')
  learningState.setLoading(true)
  
  const aiMsgId = learningState.addMessage({ 
    role: 'assistant', 
    content: '', 
    isStreaming: true 
  })
  
  await scrollToBottom()
  
  const systemPrompt = `你是一个专业的学习助手。用户想要学习"${learningState.currentTopic.value}"。
请生成一份新的结构化学习指南。包含：核心概念、前置知识、学习路线图。请使用 Markdown 格式输出。`

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `请重新生成关于"${learningState.currentTopic.value}"的学习指南` }
  ]

  try {
    await streamChat(
      messages,
      (chunk) => {
        learningState.appendGuideContent(chunk)
        learningState.updateMessage(aiMsgId, { content: learningState.guideContent.value })
        scrollToBottom()
      },
      () => {
        learningState.updateMessage(aiMsgId, { isStreaming: false })
        learningState.completeGuide()
      }
    )
  } catch (error) {
    const errorMsg = isLLMServiceError(error) ? error.message : '重新生成学习指南时发生错误'
    learningState.setError(errorMsg)
    learningState.updateMessage(aiMsgId, { content: errorMsg, isStreaming: false })
    learningState.setLoading(false)
  }
}

async function handleStartQuiz() {
  learningState.startGeneratingQuiz()
  
  const systemPrompt = `你是一个专业的学习助手。基于用户学习的主题"${learningState.currentTopic.value}"，生成3-5道单选题测验。
你必须严格按照以下 JSON 格式输出，不要包含任何其他文字：
{
  "topic": "主题名称",
  "questions": [
    { "id": 1, "question": "问题内容", "options": ["选项A", "选项B", "选项C", "选项D"], "correctIndex": 0, "explanation": "答案解释" }
  ]
}`

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `请为"${learningState.currentTopic.value}"生成测验题目` }
  ]

  try {
    const result = await generateJSON<Quiz>(messages)
    const validatedQuiz = parseAndValidateQuiz(JSON.stringify(result))
    learningState.completeQuizGeneration(validatedQuiz)
  } catch (error) {
    const errorMsg = isLLMServiceError(error) ? error.message : '生成测验时发生错误'
    learningState.setError(errorMsg)
    learningState.setLoading(false)
    learningState.setPhase('guide_ready')
  }
}

async function handleQuizComplete(_result: QuizResult) {
  learningState.completeQuiz()
}

async function handleStartFlashcards() {
  learningState.startGeneratingFlashcards()
  
  const systemPrompt = `你是一个专业的学习助手。基于用户学习的主题"${learningState.currentTopic.value}"，生成5-10张记忆闪卡。
你必须严格按照以下 JSON 格式输出：
{ "cards": [{ "id": 1, "front": "问题或概念", "back": "答案或解释" }] }`

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `请为"${learningState.currentTopic.value}"生成记忆闪卡` }
  ]

  try {
    const result = await generateJSON<{ cards: unknown[] }>(messages)
    const validatedCards = parseAndValidateFlashcards(JSON.stringify(result))
    learningState.completeFlashcardGeneration(validatedCards)
  } catch (error) {
    const errorMsg = isLLMServiceError(error) ? error.message : '生成闪卡时发生错误'
    learningState.setError(errorMsg)
    learningState.setLoading(false)
    learningState.setPhase('quiz_complete')
  }
}

function handleFlashcardsComplete() {
  learningState.completeLearning()
}

function handleRestart() {
  learningState.reset()
}
</script>

<template>
  <div class="chat-container">
    <!-- 顶部栏 -->
    <header class="chat-header">
      <div class="header-left">
        <div class="mode-tabs">
          <button 
            class="tab-btn" 
            :class="{ active: currentMode === 'learn' }"
            @click="switchMode('learn')"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
            </svg>
            学习
          </button>
          <button 
            class="tab-btn" 
            :class="{ active: currentMode === 'chat' }"
            @click="switchMode('chat')"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            对话
          </button>
        </div>
      </div>
      
      <div class="header-right">
        <template v-if="canUseFeature">
          <span class="status-text">已激活</span>
          <button class="icon-btn" @click="handleLogout" title="退出">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </template>
        <button v-else class="auth-btn" @click="showPaymentModal = true">
          激活使用
        </button>
      </div>
    </header>

    <!-- 主内容区 -->
    <main class="chat-body">
      <!-- 学习模式 -->
      <template v-if="currentMode === 'learn'">
        <div v-if="learningState.messages.value.length === 0" class="empty-state">
          <div class="empty-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
            </svg>
          </div>
          <h2>AI 学习助手</h2>
          <p>输入任何主题，AI 将为你生成学习指南、测验和记忆卡片</p>
          
          <div v-if="canUseFeature" class="quick-actions">
            <button class="quick-btn" @click="handleLearnSubmit('Vue 3 组合式 API')">Vue 3 组合式 API</button>
            <button class="quick-btn" @click="handleLearnSubmit('机器学习基础')">机器学习基础</button>
            <button class="quick-btn" @click="handleLearnSubmit('TypeScript 高级类型')">TypeScript 高级类型</button>
          </div>
          
          <div v-else class="auth-prompt">
            <p>请先激活后使用</p>
            <button class="primary-btn" @click="showPaymentModal = true">立即激活</button>
          </div>
        </div>

        <div v-else ref="messagesContainer" class="messages-area">
          <MessageItem
            v-for="message in learningState.messages.value.filter(m => m.role === 'user')"
            :key="message.id"
            :message="message"
          />
          
          <ArtifactContainer
            v-if="learningState.phase.value !== 'idle'"
            :phase="learningState.phase.value"
            :guide-content="learningState.guideContent.value"
            :quiz-data="learningState.quizData.value"
            :flashcard-data="learningState.flashcardData.value"
            :is-loading="learningState.isLoading.value"
            @regenerate="handleRegenerate"
            @start-quiz="handleStartQuiz"
            @quiz-complete="handleQuizComplete"
            @start-flashcards="handleStartFlashcards"
            @flashcards-complete="handleFlashcardsComplete"
            @restart="handleRestart"
          />
        </div>
      </template>

      <!-- 对话模式 -->
      <template v-else>
        <div v-if="chatMessages.length === 0" class="empty-state">
          <div class="empty-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <h2>AI 对话助手</h2>
          <p>与 AI 自由对话，获取问题解答和技术支持</p>
          
          <div v-if="!canUseFeature" class="auth-prompt">
            <p>请先激活后使用</p>
            <button class="primary-btn" @click="showPaymentModal = true">立即激活</button>
          </div>
        </div>

        <div v-else ref="messagesContainer" class="messages-area">
          <MessageItem
            v-for="message in chatMessages"
            :key="message.id"
            :message="message"
          />
        </div>
        
        <button 
          v-if="chatMessages.length > 0" 
          class="clear-btn"
          @click="clearChat"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
          </svg>
          清空
        </button>
      </template>
    </main>

    <!-- 错误提示 -->
    <Transition name="toast">
      <div v-if="learningState.error.value" class="error-bar">
        <span>{{ learningState.error.value }}</span>
        <button @click="learningState.setError(null)">×</button>
      </div>
    </Transition>

    <!-- 输入区域 -->
    <InputArea
      :disabled="currentMode === 'learn' ? !learningState.canSubmit.value : chatLoading"
      :is-loading="currentMode === 'learn' ? learningState.isLoading.value : chatLoading"
      :placeholder="currentMode === 'learn' ? '输入你想学习的主题...' : '输入你的问题...'"
      @submit="currentMode === 'learn' ? handleLearnSubmit($event) : handleChatSubmit($event)"
    />

    <PaymentModal 
      v-if="showPaymentModal"
      @close="showPaymentModal = false"
      @authenticated="handleAuthenticated"
    />
  </div>
</template>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 120px);
  max-width: 800px;
  margin: 0 auto;
  background: var(--bg-secondary);
  border-radius: 1rem;
  border: 1px solid var(--glass-border);
  overflow: hidden;
}

/* 顶部栏 */
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--glass-border);
  background: var(--bg-primary);
}

.header-left {
  display: flex;
  align-items: center;
}

.mode-tabs {
  display: flex;
  gap: 0.25rem;
  padding: 0.25rem;
  background: var(--glass-bg);
  border-radius: 0.5rem;
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: transparent;
  border: none;
  border-radius: 0.375rem;
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.tab-btn.active {
  background: var(--accent);
  color: white;
}

.tab-btn:hover:not(.active) {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.05);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.status-text {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: transparent;
  border: 1px solid var(--glass-border);
  border-radius: 0.5rem;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}

.icon-btn:hover {
  background: var(--glass-bg);
  color: var(--text-primary);
}

.auth-btn {
  padding: 0.5rem 1rem;
  background: var(--accent);
  border: none;
  border-radius: 0.5rem;
  color: white;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.auth-btn:hover {
  background: #2563eb;
}

/* 主内容区 */
.chat-body {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
}

/* 空状态 */
.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  text-align: center;
}

.empty-icon {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--glass-bg);
  border-radius: 1rem;
  margin-bottom: 1.5rem;
  color: var(--text-secondary);
}

.empty-state h2 {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}

.empty-state p {
  color: var(--text-secondary);
  font-size: 0.95rem;
  margin-bottom: 1.5rem;
  max-width: 400px;
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: center;
}

.quick-btn {
  padding: 0.5rem 1rem;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 2rem;
  color: var(--text-secondary);
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s;
}

.quick-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
  border-color: var(--accent);
}

.auth-prompt {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.auth-prompt p {
  margin-bottom: 0;
}

.primary-btn {
  padding: 0.625rem 1.5rem;
  background: var(--accent);
  border: none;
  border-radius: 0.5rem;
  color: white;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.primary-btn:hover {
  background: #2563eb;
}

/* 消息区域 */
.messages-area {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* 清空按钮 */
.clear-btn {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.75rem;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 0.375rem;
  color: var(--text-secondary);
  font-size: 0.75rem;
  cursor: pointer;
  transition: all 0.2s;
}

.clear-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

/* 错误提示 */
.error-bar {
  position: absolute;
  bottom: 80px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background: var(--bg-primary);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 0.5rem;
  color: var(--text-primary);
  font-size: 0.875rem;
}

.error-bar button {
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 1.25rem;
  cursor: pointer;
  padding: 0;
  line-height: 1;
}

.error-bar button:hover {
  color: var(--text-primary);
}

/* 动画 */
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}

/* 移动端适配 */
@media (max-width: 640px) {
  .chat-container {
    height: calc(100vh - 100px);
    border-radius: 0;
    border-left: none;
    border-right: none;
  }
  
  .chat-header {
    padding: 0.5rem 0.75rem;
  }
  
  .tab-btn {
    padding: 0.375rem 0.75rem;
    font-size: 0.8rem;
  }
  
  .empty-state h2 {
    font-size: 1.25rem;
  }
  
  .quick-actions {
    flex-direction: column;
  }
  
  .quick-btn {
    width: 100%;
  }
}
</style>
