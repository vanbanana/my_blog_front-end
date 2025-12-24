<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Editor } from '@bytemd/vue-next'
import gfm from '@bytemd/plugin-gfm'
import highlight from '@bytemd/plugin-highlight'
import { streamChat } from '@/services/llm.service'
import 'bytemd/dist/index.css'
import 'highlight.js/styles/github.css'

const route = useRoute()
const router = useRouter()

// Article data
const article = ref({
  id: null as number | null,
  title: '',
  slug: '',
  summary: '',
  content: '',
  coverId: null as number | null,
  category: '',
  tags: [] as string[],
  status: 'DRAFT' as 'DRAFT' | 'PUBLISHED'
})

// 标签输入
const tagInput = ref('')

function addTag() {
  const tag = tagInput.value.trim()
  if (tag && !article.value.tags.includes(tag)) {
    article.value.tags.push(tag)
  }
  tagInput.value = ''
}

function removeTag(tag: string) {
  article.value.tags = article.value.tags.filter(t => t !== tag)
}

// 封面图相关
interface Media {
  id: number
  url: string
  originalName: string
}

const showMediaPicker = ref(false)
const mediaList = ref<Media[]>([])
const coverPreview = ref<Media | null>(null)

async function loadMediaList() {
  try {
    const res = await fetch(`${API_BASE}/api/media`, { credentials: 'include' })
    if (res.ok) {
      const data = await res.json()
      mediaList.value = data.data || []
    }
  } catch (error) {
    console.error('Failed to load media:', error)
  }
}

function openMediaPicker() {
  loadMediaList()
  showMediaPicker.value = true
}

function selectCover(media: Media) {
  article.value.coverId = media.id
  coverPreview.value = media
  showMediaPicker.value = false
}

function removeCover() {
  article.value.coverId = null
  coverPreview.value = null
}

// UI state
const showMetaPanel = ref(true)
const saving = ref(false)
const publishing = ref(false)
const lastSaved = ref<Date | null>(null)
const saveStatus = ref<'saved' | 'saving' | 'unsaved'>('saved')

// ByteMD plugins
const plugins = [gfm(), highlight()]

// API base URL
const API_BASE = import.meta.env.VITE_API_URL || ''

// Auto-generate slug from title
watch(() => article.value.title, (newTitle) => {
  if (!article.value.id) {
    article.value.slug = newTitle
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
      .replace(/^-|-$/g, '')
  }
})

// Mark as unsaved when content changes
watch([
  () => article.value.title, 
  () => article.value.content, 
  () => article.value.summary,
  () => article.value.category,
  () => article.value.tags
], () => {
  if (lastSaved.value) {
    saveStatus.value = 'unsaved'
  }
}, { deep: true })

// Load article if editing
onMounted(async () => {
  const id = route.params.id
  if (id && id !== 'new') {
    await loadArticle(Number(id))
  }
  startAutoSave()
})

// Auto-save timer
let autoSaveTimer: number | null = null

function startAutoSave() {
  autoSaveTimer = window.setInterval(async () => {
    if (saveStatus.value === 'unsaved' && article.value.title) {
      await saveDraft()
    }
  }, 30000) // 30 seconds
}

onUnmounted(() => {
  if (autoSaveTimer) {
    clearInterval(autoSaveTimer)
  }
})

async function loadArticle(id: number) {
  try {
    const res = await fetch(`${API_BASE}/api/articles/${id}`, {
      credentials: 'include'
    })
    if (res.ok) {
      const data = await res.json()
      const loadedData = data.data
      article.value = {
        ...article.value,
        ...loadedData,
        // 确保 tags 是数组
        tags: Array.isArray(loadedData.tags) ? loadedData.tags : []
      }
      // 加载封面图预览
      if (loadedData.cover) {
        coverPreview.value = loadedData.cover
      }
    }
  } catch (error) {
    console.error('Failed to load article:', error)
  }
}

async function saveDraft() {
  if (!article.value.title) return
  
  saving.value = true
  saveStatus.value = 'saving'
  
  try {
    const method = article.value.id ? 'PUT' : 'POST'
    const url = article.value.id 
      ? `${API_BASE}/api/articles/${article.value.id}`
      : `${API_BASE}/api/articles`
    
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        title: article.value.title,
        slug: article.value.slug,
        summary: article.value.summary,
        content: article.value.content,
        coverId: article.value.coverId,
        category: article.value.category || null,
        tags: article.value.tags.length > 0 ? article.value.tags : null
      })
    })
    
    if (res.ok) {
      const data = await res.json()
      article.value.id = data.data.id
      lastSaved.value = new Date()
      saveStatus.value = 'saved'
      
      // Update URL if new article
      if (!route.params.id || route.params.id === 'new') {
        router.replace(`/admin/articles/${data.data.id}`)
      }
    }
  } catch (error) {
    console.error('Failed to save:', error)
    saveStatus.value = 'unsaved'
  } finally {
    saving.value = false
  }
}

async function publish() {
  if (!article.value.title || !article.value.content) {
    alert('请填写标题和内容后再发布')
    return
  }
  
  if (!confirm('确定要发布这篇文章吗？')) return
  
  publishing.value = true
  
  try {
    // Save first
    await saveDraft()
    
    // Then publish
    const res = await fetch(`${API_BASE}/api/articles/${article.value.id}/publish`, {
      method: 'POST',
      credentials: 'include'
    })
    
    if (res.ok) {
      article.value.status = 'PUBLISHED'
      alert('发布成功！')
    }
  } catch (error) {
    console.error('Failed to publish:', error)
    alert('发布失败')
  } finally {
    publishing.value = false
  }
}

async function unpublish() {
  if (!confirm('确定要取消发布吗？')) return
  
  try {
    const res = await fetch(`${API_BASE}/api/articles/${article.value.id}/unpublish`, {
      method: 'POST',
      credentials: 'include'
    })
    
    if (res.ok) {
      article.value.status = 'DRAFT'
    }
  } catch (error) {
    console.error('Failed to unpublish:', error)
  }
}

// Image upload handler
async function uploadImage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)
  
  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    credentials: 'include',
    body: formData
  })
  
  if (res.ok) {
    const data = await res.json()
    return `${API_BASE}${data.data.url}`
  }
  throw new Error('Upload failed')
}

// ByteMD upload images handler
const uploadImages = async (files: File[]) => {
  const results = []
  for (const file of files) {
    try {
      const url = await uploadImage(file)
      results.push({ url, alt: file.name, title: file.name })
    } catch {
      // Skip failed uploads
    }
  }
  return results
}

function handleEditorChange(v: string) {
  article.value.content = v
}

const saveStatusText = computed(() => {
  if (saveStatus.value === 'saving') return '保存中...'
  if (saveStatus.value === 'saved' && lastSaved.value) {
    return `已保存于 ${lastSaved.value.toLocaleTimeString()}`
  }
  return '未保存'
})

// ========== AI 助手 ==========
const showAIPanel = ref(false)
const aiInput = ref('')
const aiLoading = ref(false)
const aiMessages = ref<{ role: 'user' | 'assistant'; content: string }[]>([])
const aiChatBody = ref<HTMLElement | null>(null)

const aiQuickActions = [
  { label: '润色全文', action: 'polish' },
  { label: '生成摘要', action: 'summary' },
  { label: '查资料', action: 'research' },
  { label: '优化排版', action: 'format' },
]

// 生成摘要专用
const summaryLoading = ref(false)

async function handleAIAction(action: string) {
  // 生成摘要特殊处理 - 直接填入摘要框
  if (action === 'summary') {
    await generateSummary()
    return
  }
  
  let prompt = ''
  const content = article.value.content || ''
  
  switch (action) {
    case 'polish':
      prompt = `请直接输出润色后的文章内容，不要任何开场白或解释，不要说"当然"、"好的"之类的话，直接给出润色后的完整文章：\n\n${content}`
      break
    case 'research':
      prompt = `我正在写一篇关于"${article.value.title || '未命名'}"的文章，请帮我查找相关资料和参考信息。`
      break
    case 'format':
      prompt = `请直接输出优化排版后的 Markdown 文章，不要任何开场白或解释，直接给出排版后的完整内容：\n\n${content}`
      break
    default:
      return
  }
  
  await sendAIMessage(prompt)
}

async function sendAIMessage(message?: string) {
  const userMessage = message || aiInput.value.trim()
  if (!userMessage || aiLoading.value) return
  
  aiMessages.value.push({ role: 'user', content: userMessage })
  aiInput.value = ''
  aiLoading.value = true
  
  // 滚动到底部
  await nextTick()
  scrollAIToBottom()
  
  // 添加助手消息占位
  aiMessages.value.push({ role: 'assistant', content: '' })
  const assistantIndex = aiMessages.value.length - 1
  
  try {
    const systemPrompt = `你是一个专业的写作助手，帮助用户润色文章、生成摘要、查找资料和优化排版。
当前文章标题：${article.value.title || '未命名'}
当前文章分类：${article.value.category || '未分类'}
重要规则：
- 当用户要求润色或优化排版时，直接输出处理后的内容，不要任何开场白
- 不要说"当然可以"、"好的"、"以下是"之类的话
- 直接给出结果，简洁高效`

    await streamChat(
      [
        { role: 'system', content: systemPrompt },
        ...aiMessages.value.slice(0, -1).map(m => ({ role: m.role, content: m.content })),
      ],
      (chunk) => {
        if (aiMessages.value[assistantIndex]) {
          aiMessages.value[assistantIndex].content += chunk
        }
        scrollAIToBottom()
      },
      () => {
        aiLoading.value = false
      }
    )
  } catch (error) {
    console.error('AI error:', error)
    if (aiMessages.value[assistantIndex]) {
      aiMessages.value[assistantIndex].content = '抱歉，AI 服务暂时不可用，请稍后再试。'
    }
    aiLoading.value = false
  }
}

function scrollAIToBottom() {
  if (aiChatBody.value) {
    aiChatBody.value.scrollTop = aiChatBody.value.scrollHeight
  }
}

function applyAIResult(content: string) {
  // 提取代码块中的内容或直接使用
  const codeBlockMatch = content.match(/```(?:markdown)?\n?([\s\S]*?)```/)
  const newContent = codeBlockMatch && codeBlockMatch[1] ? codeBlockMatch[1].trim() : content
  
  if (confirm('确定要将 AI 生成的内容应用到文章吗？这将替换当前内容。')) {
    article.value.content = newContent
  }
}

function clearAIChat() {
  aiMessages.value = []
}

// 生成摘要 - 直接填入摘要输入框
async function generateSummary() {
  if (summaryLoading.value || !article.value.content) return
  
  summaryLoading.value = true
  let summary = ''
  
  try {
    const systemPrompt = '你是一个专业的写作助手。请为文章生成一段简洁的摘要，100-150字，不要使用任何格式标记，直接输出纯文本。'
    const userPrompt = `请为以下文章生成摘要：\n\n${article.value.content}`
    
    await streamChat(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      (chunk) => {
        summary += chunk
        article.value.summary = summary
      },
      () => {
        summaryLoading.value = false
      }
    )
  } catch (error) {
    console.error('Generate summary error:', error)
    summaryLoading.value = false
  }
}
</script>

<template>
  <div class="editor-container">
    <!-- Header -->
    <header class="editor-header">
      <div class="header-left">
        <router-link to="/admin" class="back-btn">← 返回</router-link>
        <span class="save-status" :class="saveStatus">{{ saveStatusText }}</span>
      </div>
      <div class="header-right">
        <button @click="showAIPanel = !showAIPanel" class="btn btn-ai" :class="{ active: showAIPanel }">
          AI 助手
        </button>
        <button @click="saveDraft" :disabled="saving" class="btn btn-secondary">
          {{ saving ? '保存中...' : '保存草稿' }}
        </button>
        <button 
          v-if="article.status === 'DRAFT'"
          @click="publish" 
          :disabled="publishing" 
          class="btn btn-primary"
        >
          {{ publishing ? '发布中...' : '发布' }}
        </button>
        <button 
          v-else
          @click="unpublish" 
          class="btn btn-warning"
        >
          取消发布
        </button>
      </div>
    </header>

    <!-- Meta Panel -->
    <div class="meta-panel" :class="{ collapsed: !showMetaPanel }">
      <button class="toggle-meta" @click="showMetaPanel = !showMetaPanel">
        {{ showMetaPanel ? '收起' : '展开' }} 元数据
      </button>
      <div v-show="showMetaPanel" class="meta-fields">
        <div class="field">
          <label>标题</label>
          <input v-model="article.title" placeholder="文章标题" />
        </div>
        <div class="field">
          <label>Slug</label>
          <input v-model="article.slug" placeholder="url-slug" />
        </div>
        <div class="field">
          <label>分类</label>
          <input v-model="article.category" placeholder="输入分类，如：技术、生活" />
        </div>
        <div class="field">
          <label>摘要</label>
          <textarea v-model="article.summary" placeholder="文章摘要" rows="2"></textarea>
        </div>
        <div class="field field-tags">
          <label>标签</label>
          <div class="tags-input">
            <div class="tags-list">
              <span v-for="tag in article.tags" :key="tag" class="tag">
                {{ tag }}
                <button type="button" @click="removeTag(tag)" class="tag-remove">×</button>
              </span>
            </div>
            <input 
              v-model="tagInput" 
              placeholder="输入标签后按回车" 
              @keydown.enter.prevent="addTag"
            />
          </div>
        </div>
        <div class="field field-cover">
          <label>封面图</label>
          <div class="cover-picker">
            <div v-if="coverPreview" class="cover-preview">
              <img :src="`${API_BASE}${coverPreview.url}`" :alt="coverPreview.originalName" />
              <button type="button" @click="removeCover" class="cover-remove">✕</button>
            </div>
            <button v-else type="button" @click="openMediaPicker" class="cover-select-btn">
              选择封面图
            </button>
            <button v-if="coverPreview" type="button" @click="openMediaPicker" class="cover-change-btn">
              更换
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Media Picker Modal -->
    <div v-if="showMediaPicker" class="modal-overlay" @click.self="showMediaPicker = false">
      <div class="media-picker-modal">
        <div class="modal-header">
          <h3>选择封面图</h3>
          <button @click="showMediaPicker = false" class="close-btn">✕</button>
        </div>
        <div class="media-grid">
          <div 
            v-for="media in mediaList" 
            :key="media.id" 
            class="media-item"
            @click="selectCover(media)"
          >
            <img :src="`${API_BASE}${media.url}`" :alt="media.originalName" />
          </div>
          <div v-if="mediaList.length === 0" class="empty-media">
            暂无图片，请先在媒体库上传
          </div>
        </div>
      </div>
    </div>

    <!-- Editor + AI Panel -->
    <div class="editor-wrapper">
      <div class="editor-main">
        <Editor
          :value="article.content"
          :plugins="plugins"
          :uploadImages="uploadImages"
          @change="handleEditorChange"
        />
      </div>

      <!-- AI 助手面板 -->
      <div class="ai-panel" :class="{ open: showAIPanel }">
        <div class="ai-header">
          <h3>AI 写作助手</h3>
          <button @click="showAIPanel = false" class="ai-close">×</button>
        </div>

        <!-- 快捷操作 -->
        <div class="ai-quick-actions">
          <button 
            v-for="action in aiQuickActions" 
            :key="action.action"
            @click="handleAIAction(action.action)"
            :disabled="aiLoading || (action.action === 'summary' && summaryLoading)"
            class="quick-action-btn"
          >
            <span>{{ action.label }}</span>
            <span v-if="action.action === 'summary' && summaryLoading" class="loading-dot">...</span>
          </button>
        </div>

        <!-- 对话区域 -->
        <div class="ai-chat-body" ref="aiChatBody">
          <div v-if="aiMessages.length === 0" class="ai-empty">
            <p>你好，我是 AI 写作助手</p>
            <p>可以帮你润色文章、查资料、优化排版</p>
          </div>
          <div 
            v-for="(msg, idx) in aiMessages" 
            :key="idx" 
            class="ai-message"
            :class="msg.role"
          >
            <div class="message-content">
              <pre v-if="msg.role === 'assistant'">{{ msg.content }}<span v-if="aiLoading && idx === aiMessages.length - 1" class="typing-cursor">|</span></pre>
              <span v-else>{{ msg.content }}</span>
            </div>
            <button 
              v-if="msg.role === 'assistant' && msg.content && !aiLoading"
              @click="applyAIResult(msg.content)"
              class="apply-btn"
              title="应用到文章"
            >
              应用到文章
            </button>
          </div>
        </div>

        <!-- 输入区域 -->
        <div class="ai-input-area">
          <input 
            v-model="aiInput"
            @keydown.enter="sendAIMessage()"
            :disabled="aiLoading"
            placeholder="输入问题或需求..."
            class="ai-input"
          />
          <button @click="sendAIMessage()" :disabled="aiLoading || !aiInput.trim()" class="ai-send-btn">
            {{ aiLoading ? '...' : '发送' }}
          </button>
        </div>

        <button v-if="aiMessages.length > 0" @click="clearAIChat" class="ai-clear-btn">
          清空对话
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.editor-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #fff;
}

.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  border-bottom: 1px solid #e5e7eb;
  background: #fff;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-btn {
  color: #6b7280;
  text-decoration: none;
}

.back-btn:hover {
  color: #111;
}

.save-status {
  font-size: 13px;
  color: #9ca3af;
}

.save-status.saved { color: #10b981; }
.save-status.saving { color: #f59e0b; }
.save-status.unsaved { color: #ef4444; }

.header-right {
  display: flex;
  gap: 8px;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: #f3f4f6;
  color: #374151;
}

.btn-secondary:hover:not(:disabled) {
  background: #e5e7eb;
}

.btn-primary {
  background: #3b82f6;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2563eb;
}

.btn-warning {
  background: #f59e0b;
  color: white;
}

.meta-panel {
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
  background: #f9fafb;
}

.toggle-meta {
  background: none;
  border: none;
  color: #6b7280;
  cursor: pointer;
  font-size: 13px;
  margin-bottom: 12px;
}

.meta-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.field label {
  display: block;
  font-size: 13px;
  color: #6b7280;
  margin-bottom: 4px;
}

.field input,
.field textarea,
.field select {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  background: #ffffff;
  color: #1f2937;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.field input::placeholder,
.field textarea::placeholder {
  color: #9ca3af;
}

.field input:focus,
.field textarea:focus,
.field select:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.field-tags {
  grid-column: 1 / -1;
}

.tags-input {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 14px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #ffffff;
  min-height: 44px;
  align-items: center;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.tags-input:focus-within {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  background: #e0e7ff;
  color: #3730a3;
  border-radius: 4px;
  font-size: 13px;
}

.tag-remove {
  background: none;
  border: none;
  color: #6366f1;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  padding: 0;
}

.tag-remove:hover {
  color: #4338ca;
}

.tags-input input {
  flex: 1;
  min-width: 120px;
  border: none;
  padding: 0;
  font-size: 14px;
  background: transparent;
  color: #1f2937;
}

.tags-input input::placeholder {
  color: #9ca3af;
}

.tags-input input:focus {
  outline: none;
}

.editor-wrapper {
  flex: 1;
  display: flex;
  position: relative;
  overflow: hidden;
}

.editor-main {
  flex: 1;
  overflow: hidden;
}

.editor-main :deep(.bytemd) {
  height: 100%;
}

.editor-main :deep(.bytemd-toolbar) {
  border-bottom: 1px solid #e5e7eb;
}

.btn-ai {
  background: linear-gradient(135deg, #3b82f6, #8b5cf6);
  color: white;
}

.btn-ai:hover {
  background: linear-gradient(135deg, #2563eb, #7c3aed);
}

.btn-ai.active {
  background: #6b7280;
}

/* AI 面板 */
.ai-panel {
  position: absolute;
  right: -360px;
  top: 0;
  bottom: 0;
  width: 360px;
  background: #1e293b;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  transition: right 0.3s ease;
  z-index: 99;
}

.ai-panel.open {
  right: 0;
}

.ai-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.ai-header h3 {
  color: white;
  font-size: 16px;
  margin: 0;
}

.ai-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  font-size: 18px;
  cursor: pointer;
}

/* 快捷操作 */
.ai-quick-actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  padding: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.quick-action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: white;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.quick-action-btn:hover:not(:disabled) {
  background: rgba(59, 130, 246, 0.2);
  border-color: rgba(59, 130, 246, 0.4);
}

.quick-action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.loading-dot {
  margin-left: 4px;
}

/* 对话区域 */
.ai-chat-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.ai-empty {
  text-align: center;
  color: rgba(255, 255, 255, 0.4);
  padding: 40px 20px;
  font-size: 14px;
  line-height: 1.8;
}

.ai-message {
  margin-bottom: 16px;
}

.ai-message.user .message-content {
  background: rgba(59, 130, 246, 0.2);
  color: #93c5fd;
  padding: 10px 14px;
  border-radius: 12px 12px 4px 12px;
  font-size: 14px;
  margin-left: 40px;
}

.ai-message.assistant .message-content {
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.9);
  padding: 12px 14px;
  border-radius: 12px 12px 12px 4px;
  font-size: 14px;
  margin-right: 40px;
}

.ai-message.assistant pre {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: inherit;
}

.typing-cursor {
  animation: blink 1s infinite;
  color: #3b82f6;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

.apply-btn {
  margin-top: 8px;
  padding: 6px 12px;
  background: rgba(34, 197, 94, 0.2);
  border: 1px solid rgba(34, 197, 94, 0.4);
  border-radius: 6px;
  color: #4ade80;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.apply-btn:hover {
  background: rgba(34, 197, 94, 0.3);
}

/* 输入区域 */
.ai-input-area {
  display: flex;
  gap: 8px;
  padding: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.ai-input {
  flex: 1;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: white;
  font-size: 14px;
}

.ai-input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.ai-input:focus {
  outline: none;
  border-color: #3b82f6;
}

.ai-send-btn {
  padding: 10px 16px;
  background: #3b82f6;
  border: none;
  border-radius: 8px;
  color: white;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.ai-send-btn:hover:not(:disabled) {
  background: #2563eb;
}

.ai-send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ai-clear-btn {
  margin: 0 12px 12px;
  padding: 8px;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: rgba(255, 255, 255, 0.4);
  font-size: 12px;
  cursor: pointer;
}

.ai-clear-btn:hover {
  color: white;
  border-color: rgba(255, 255, 255, 0.3);
}

/* Cover Picker */
.field-cover {
  grid-column: 1 / -1;
}

.cover-picker {
  display: flex;
  align-items: center;
  gap: 12px;
}

.cover-preview {
  position: relative;
  width: 160px;
  height: 100px;
  border-radius: 8px;
  overflow: hidden;
}

.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-remove {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 24px;
  height: 24px;
  background: rgba(0,0,0,0.6);
  color: white;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 12px;
}

.cover-select-btn,
.cover-change-btn {
  padding: 8px 16px;
  background: #f3f4f6;
  border: 1px dashed #d1d5db;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  color: #6b7280;
}

.cover-select-btn:hover,
.cover-change-btn:hover {
  background: #e5e7eb;
}

/* Media Picker Modal */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.media-picker-modal {
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 800px;
  max-height: 80vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
}

.modal-header h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  color: #6b7280;
}

.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
  padding: 20px;
  overflow-y: auto;
}

.media-item {
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.2s;
}

.media-item:hover {
  border-color: #3b82f6;
}

.media-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.empty-media {
  grid-column: 1 / -1;
  text-align: center;
  padding: 40px;
  color: #9ca3af;
}
</style>
