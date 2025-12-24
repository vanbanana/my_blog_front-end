<script setup lang="ts">
/**
 * GlobalAI - 全局 AI 助手悬浮按钮
 * 在博客页面显示，支持文章推荐和问答
 */
import { ref, computed, nextTick, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import gsap from 'gsap'
import { renderMarkdown } from '@/utils/markdown'
import { streamChat, isLLMServiceError } from '@/services/llm.service'
import { api } from '@/utils/http'
import type { ChatMessage } from '@/types/learn'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  isStreaming?: boolean
}

interface Article {
  id: number
  title: string
  slug: string
  summary: string | null
}

// 状态
const route = useRoute()
const router = useRouter()
const isOpen = ref(false)
const messages = ref<Message[]>([])
const inputValue = ref('')
const isLoading = ref(false)
const messagesRef = ref<HTMLElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLElement | null>(null)
const articles = ref<Article[]>([])

// 判断是否在博客相关页面显示
const shouldShow = computed(() => {
  const path = route.path
  return path === '/blog' || path.startsWith('/blog/')
})

// 判断是否在文章详情页
const isArticleDetail = computed(() => {
  return route.path.startsWith('/blog/') && route.params.id
})

// 预设问题
const presetQuestions = computed(() => {
  if (isArticleDetail.value) {
    return [
      { label: '总结要点', prompt: '请帮我总结这篇文章的核心要点' },
      { label: '深入解释', prompt: '请更详细地解释这篇文章的内容' },
      { label: '推荐相关', prompt: '根据这篇文章，推荐一些相关的文章' },
    ]
  }
  return [
    { label: '推荐文章', prompt: '请根据我的兴趣推荐一些文章' },
    { label: '技术入门', prompt: '我想学习编程，有什么入门文章推荐？' },
    { label: '最新内容', prompt: '博客最近有什么新文章？' },
  ]
})

// 获取文章列表
async function fetchArticles() {
  try {
    const res = await api.get<Article[]>('/articles')
    articles.value = res.data || []
  } catch (e) {
    console.error('Failed to fetch articles:', e)
  }
}

// 打开面板
function openPanel() {
  isOpen.value = true
  nextTick(() => {
    if (panelRef.value) {
      gsap.fromTo(panelRef.value,
        { y: 20, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.7)' }
      )
    }
  })
}

// 关闭面板
function closePanel() {
  if (panelRef.value) {
    gsap.to(panelRef.value, {
      y: 20, opacity: 0, scale: 0.95,
      duration: 0.25, ease: 'power2.in',
      onComplete: () => { isOpen.value = false }
    })
  }
}

// 滚动到底部
async function scrollToBottom() {
  await nextTick()
  if (messagesRef.value) {
    gsap.to(messagesRef.value, {
      scrollTop: messagesRef.value.scrollHeight,
      duration: 0.3, ease: 'power2.out'
    })
  }
}

// 构建系统提示
function buildSystemPrompt(): string {
  const articleList = articles.value.map(a => 
    `- 《${a.title}》(slug: ${a.slug})${a.summary ? `: ${a.summary}` : ''}`
  ).join('\n')
  
  return `你是一个博客 AI 助手，帮助用户了解博客内容和推荐文章。

博客文章列表：
${articleList}

规则：
1. 当用户询问文章推荐时，从上面的列表中选择合适的文章推荐
2. 推荐文章时，必须使用这个格式：[文章标题](/blog/slug)，例如：[我的第一篇文章](/blog/my-first-post)
3. 回答要简洁、友好、有帮助
4. 使用中文回答
5. 每篇推荐的文章都要用上面的链接格式，方便用户点击阅读`
}

// 发送消息
async function sendMessage(content: string) {
  if (!content.trim() || isLoading.value) return
  
  const timestamp = Date.now()
  const randomId = Math.random().toString(36).slice(2, 9)
  
  messages.value.push({
    id: `user-${timestamp}-${randomId}`,
    role: 'user',
    content: content.trim()
  })
  
  inputValue.value = ''
  
  const aiMsgId = `ai-${timestamp}-${randomId}`
  messages.value.push({
    id: aiMsgId,
    role: 'assistant',
    content: '',
    isStreaming: true
  })
  
  isLoading.value = true
  await scrollToBottom()
  
  const history: ChatMessage[] = [
    { role: 'system', content: buildSystemPrompt() },
    ...messages.value.slice(0, -1).map(m => ({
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
        const idx = messages.value.findIndex(m => m.id === aiMsgId)
        if (idx !== -1) {
          const msg = messages.value[idx]
          if (msg) msg.content = fullContent
        }
        scrollToBottom()
      },
      () => {
        const idx = messages.value.findIndex(m => m.id === aiMsgId)
        if (idx !== -1) {
          const msg = messages.value[idx]
          if (msg) msg.isStreaming = false
        }
        isLoading.value = false
      }
    )
  } catch (error) {
    const errorMsg = isLLMServiceError(error) ? error.message : '发生错误，请稍后重试'
    const idx = messages.value.findIndex(m => m.id === aiMsgId)
    if (idx !== -1) {
      const msg = messages.value[idx]
      if (msg) {
        msg.content = errorMsg
        msg.isStreaming = false
      }
    }
    isLoading.value = false
  }
}

function handlePreset(prompt: string) {
  sendMessage(prompt)
}

function handleSubmit() {
  sendMessage(inputValue.value)
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    handleSubmit()
  }
}

function clearMessages() {
  messages.value = []
}

// 点击链接跳转
function handleContentClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  
  // 处理 markdown 渲染的链接
  if (target.tagName === 'A') {
    const href = target.getAttribute('href')
    if (href && href.startsWith('/blog/')) {
      e.preventDefault()
      router.push(href)
      closePanel()
    }
    return
  }
  
  // 兼容旧格式：检查是否点击了文章标题格式 《xxx》
  const text = target.textContent || ''
  const match = text.match(/《(.+?)》/)
  if (match) {
    const title = match[1]
    const article = articles.value.find(a => a.title === title)
    if (article) {
      router.push(`/blog/${article.slug}`)
      closePanel()
    }
  }
}

// 初始化
onMounted(() => {
  fetchArticles()
  
  if (triggerRef.value) {
    gsap.fromTo(triggerRef.value,
      { scale: 0, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.4, delay: 0.5, ease: 'back.out(1.7)' }
    )
  }
})

// 路由变化时重新获取文章
watch(() => route.path, () => {
  if (shouldShow.value && articles.value.length === 0) {
    fetchArticles()
  }
})
</script>

<template>
  <Teleport to="body">
    <div v-if="shouldShow" class="global-ai">
      <!-- 触发按钮 -->
      <div v-show="!isOpen" ref="triggerRef" class="ai-trigger-wrapper">
        <button class="ai-trigger" @click="openPanel">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
            <circle cx="8" cy="14" r="1"/>
            <circle cx="16" cy="14" r="1"/>
          </svg>
          <span v-if="messages.length > 0" class="badge">{{ messages.length }}</span>
        </button>
        <span class="ai-hint">AI 助手</span>
      </div>

      <!-- 对话面板 -->
      <aside v-show="isOpen" ref="panelRef" class="ai-panel">
        <header class="panel-header">
          <div class="header-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
              <circle cx="8" cy="14" r="1"/>
              <circle cx="16" cy="14" r="1"/>
            </svg>
            <span>AI 助手</span>
          </div>
          <div class="header-actions">
            <button v-if="messages.length > 0" class="icon-btn" @click="clearMessages" title="清空">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
              </svg>
            </button>
            <button class="icon-btn" @click="closePanel" title="关闭">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </header>

        <div ref="messagesRef" class="messages-area" @click="handleContentClick">
          <!-- 空状态 -->
          <div v-if="messages.length === 0" class="empty-state">
            <div class="empty-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            <p class="empty-text">有什么想了解的？</p>
            <div class="presets">
              <button v-for="preset in presetQuestions" :key="preset.label"
                class="preset-btn" @click="handlePreset(preset.prompt)">
                {{ preset.label }}
              </button>
            </div>
          </div>

          <!-- 消息列表 -->
          <template v-else>
            <div v-for="msg in messages" :key="msg.id" class="message" :class="msg.role">
              <div class="msg-avatar">
                <svg v-if="msg.role === 'user'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
                <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
                </svg>
              </div>
              <div class="msg-content">
                <div v-if="msg.role === 'user'" class="msg-text">{{ msg.content }}</div>
                <div v-else class="msg-text markdown" v-html="renderMarkdown(msg.content)"></div>
                <div v-if="msg.isStreaming" class="typing">
                  <span></span><span></span><span></span>
                </div>
              </div>
            </div>
          </template>
        </div>

        <div class="input-area">
          <div class="input-wrapper">
            <input v-model="inputValue" type="text" placeholder="输入问题..."
              :disabled="isLoading" @keydown="handleKeydown" />
            <button class="send-btn" :disabled="isLoading || !inputValue.trim()" @click="handleSubmit">
              <span v-if="isLoading" class="spinner"></span>
              <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
        </div>
      </aside>
    </div>
  </Teleport>
</template>

<style scoped>
.global-ai {
  position: fixed;
  right: 24px;
  bottom: 100px;
  z-index: 9999;
}

/* 触发按钮 */
.ai-trigger-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.ai-trigger {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  background: var(--bg-secondary, #1e1e2e);
  border: 1px solid var(--glass-border, rgba(255,255,255,0.1));
  border-radius: 50%;
  color: var(--text-secondary, #a0a0a0);
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4);
}

.ai-trigger:hover {
  background: var(--accent, #3b82f6);
  color: white;
  border-color: var(--accent, #3b82f6);
  transform: scale(1.1);
  box-shadow: 0 8px 32px rgba(59, 130, 246, 0.5);
}

.ai-hint {
  padding: 4px 10px;
  background: var(--bg-secondary, #1e1e2e);
  border: 1px solid var(--glass-border, rgba(255,255,255,0.1));
  border-radius: 6px;
  color: var(--text-secondary, #a0a0a0);
  font-size: 0.7rem;
  white-space: nowrap;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}

.badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: var(--accent, #3b82f6);
  border-radius: 10px;
  color: white;
  font-size: 11px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 对话面板 */
.ai-panel {
  position: absolute;
  right: 0;
  bottom: 80px;
  width: 380px;
  height: 500px;
  background: var(--bg-secondary, #1e1e2e);
  border: 1px solid var(--glass-border, rgba(255,255,255,0.1));
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: var(--bg-primary, #121218);
  border-bottom: 1px solid var(--glass-border, rgba(255,255,255,0.1));
}

.header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-primary, #fff);
  font-size: 0.9rem;
  font-weight: 600;
}

.header-title svg { color: var(--accent, #3b82f6); }

.header-actions { display: flex; gap: 4px; }

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: var(--text-secondary, #a0a0a0);
  cursor: pointer;
  transition: all 0.2s;
}

.icon-btn:hover {
  background: var(--glass-bg, rgba(255,255,255,0.05));
  color: var(--text-primary, #fff);
}

/* 消息区域 */
.messages-area {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
}

.empty-icon {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--glass-bg, rgba(255,255,255,0.05));
  border-radius: 12px;
  color: var(--text-secondary, #a0a0a0);
  margin-bottom: 12px;
}

.empty-text {
  color: var(--text-secondary, #a0a0a0);
  font-size: 0.9rem;
  margin-bottom: 16px;
}

.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.preset-btn {
  padding: 8px 14px;
  background: var(--glass-bg, rgba(255,255,255,0.05));
  border: 1px solid var(--glass-border, rgba(255,255,255,0.1));
  border-radius: 20px;
  color: var(--text-secondary, #a0a0a0);
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s;
}

.preset-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary, #fff);
  border-color: var(--accent, #3b82f6);
}

/* 消息 */
.message {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.message.user { flex-direction: row-reverse; }

.msg-avatar {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--glass-bg, rgba(255,255,255,0.05));
  border-radius: 6px;
  color: var(--text-secondary, #a0a0a0);
  flex-shrink: 0;
}

.message.user .msg-avatar {
  background: rgba(59, 130, 246, 0.15);
  color: var(--accent, #3b82f6);
}

.msg-content { max-width: 85%; }

.msg-text {
  padding: 10px 14px;
  background: var(--glass-bg, rgba(255,255,255,0.05));
  border-radius: 12px;
  color: var(--text-primary, #fff);
  font-size: 0.85rem;
  line-height: 1.5;
}

.message.user .msg-text {
  background: rgba(59, 130, 246, 0.15);
  border-radius: 12px 12px 4px 12px;
}

.message.assistant .msg-text {
  border-radius: 12px 12px 12px 4px;
}

/* Markdown */
.markdown :deep(p) { margin: 0.5em 0; }
.markdown :deep(p:first-child) { margin-top: 0; }
.markdown :deep(p:last-child) { margin-bottom: 0; }
.markdown :deep(code) {
  background: rgba(0, 0, 0, 0.3);
  padding: 1px 4px;
  border-radius: 3px;
  font-size: 0.85em;
}
.markdown :deep(ul), .markdown :deep(ol) {
  margin: 0.5em 0;
  padding-left: 1.2em;
}
.markdown :deep(li) { margin: 0.25em 0; }

/* 文章链接样式 - 像按钮 */
.markdown :deep(a) {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  margin: 2px 0;
  background: rgba(59, 130, 246, 0.15);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 6px;
  color: #60a5fa;
  font-size: 0.8rem;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.2s;
}

.markdown :deep(a:hover) {
  background: rgba(59, 130, 246, 0.25);
  border-color: rgba(59, 130, 246, 0.5);
  color: #93c5fd;
}

.markdown :deep(a::after) {
  content: '→';
  font-size: 0.75rem;
  opacity: 0.7;
}

/* 打字动画 */
.typing {
  display: flex;
  gap: 3px;
  padding: 8px 0 0;
}

.typing span {
  width: 5px;
  height: 5px;
  background: var(--text-secondary, #a0a0a0);
  border-radius: 50%;
  animation: typing 1.4s infinite ease-in-out both;
}

.typing span:nth-child(1) { animation-delay: -0.32s; }
.typing span:nth-child(2) { animation-delay: -0.16s; }

@keyframes typing {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}

/* 输入区域 */
.input-area {
  padding: 12px 16px;
  border-top: 1px solid var(--glass-border, rgba(255,255,255,0.1));
  background: var(--bg-primary, #121218);
}

.input-wrapper {
  display: flex;
  align-items: center;
  background: var(--glass-bg, rgba(255,255,255,0.05));
  border: 1px solid var(--glass-border, rgba(255,255,255,0.1));
  border-radius: 10px;
  overflow: hidden;
  transition: all 0.2s;
}

.input-wrapper:focus-within {
  border-color: var(--accent, #3b82f6);
}

.input-wrapper input {
  flex: 1;
  padding: 10px 14px;
  background: transparent;
  border: none;
  color: var(--text-primary, #fff);
  font-size: 0.85rem;
}

.input-wrapper input:focus { outline: none; }
.input-wrapper input::placeholder {
  color: var(--text-secondary, #a0a0a0);
  opacity: 0.6;
}
.input-wrapper input:disabled { opacity: 0.5; }

.send-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin: 2px;
  background: var(--accent, #3b82f6);
  border: none;
  border-radius: 8px;
  color: white;
  cursor: pointer;
  transition: all 0.2s;
}

.send-btn:hover:not(:disabled) { background: #2563eb; }
.send-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* 移动端 */
@media (max-width: 640px) {
  .global-ai {
    right: 16px;
    bottom: 90px;
  }
  
  .ai-trigger {
    width: 48px;
    height: 48px;
  }
  
  .ai-panel {
    position: fixed;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 70vh;
    border-radius: 16px 16px 0 0;
  }
}
</style>
