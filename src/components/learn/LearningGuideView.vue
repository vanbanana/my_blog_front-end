<script setup lang="ts">
/**
 * LearningGuideView - 学习指南视图组件
 */
import { computed } from 'vue'
import { renderMarkdown } from '@/utils/markdown'

const props = defineProps<{
  content: string
  isLoading?: boolean
  isGenerating?: boolean
}>()

const emit = defineEmits<{
  (e: 'regenerate'): void
  (e: 'start-quiz'): void
}>()

const renderedContent = computed(() => renderMarkdown(props.content))
const showActions = computed(() => !props.isGenerating && props.content)
</script>

<template>
  <div class="guide-card">
    <div class="guide-header">
      <div class="header-icon">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
        </svg>
      </div>
      <h3>学习指南</h3>
    </div>
    
    <div class="guide-content markdown" v-html="renderedContent"></div>
    
    <div v-if="isGenerating" class="generating">
      <span class="dot"></span>
      <span class="dot"></span>
      <span class="dot"></span>
      <span class="text">正在生成...</span>
    </div>
    
    <div v-if="showActions" class="guide-actions">
      <button class="secondary-btn" :disabled="isLoading" @click="emit('regenerate')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M23 4v6h-6"/>
          <path d="M1 20v-6h6"/>
          <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
        </svg>
        重新生成
      </button>
      <button class="primary-btn" :disabled="isLoading" @click="emit('start-quiz')">
        {{ isLoading ? '生成中...' : '开始测验' }}
        <svg v-if="!isLoading" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="5" y1="12" x2="19" y2="12"/>
          <polyline points="12 5 19 12 12 19"/>
        </svg>
        <span v-else class="spinner"></span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.guide-card {
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 0.75rem;
  overflow: hidden;
}

.guide-header {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--glass-border);
  background: rgba(0, 0, 0, 0.2);
}

.header-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--glass-bg);
  border-radius: 0.5rem;
  color: var(--accent);
}

.guide-header h3 {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.guide-content {
  padding: 1.25rem;
  color: var(--text-primary);
  line-height: 1.7;
}

/* Markdown 样式 */
.markdown :deep(h2) {
  font-size: 1.05rem;
  font-weight: 600;
  margin: 1.25rem 0 0.625rem;
  color: var(--accent);
}

.markdown :deep(h3) {
  font-size: 0.95rem;
  font-weight: 600;
  margin: 1rem 0 0.5rem;
  color: var(--text-primary);
}

.markdown :deep(ul),
.markdown :deep(ol) {
  padding-left: 1.25rem;
  margin: 0.5rem 0;
}

.markdown :deep(li) {
  margin: 0.375rem 0;
  color: var(--text-secondary);
}

.markdown :deep(li strong) {
  color: var(--text-primary);
}

.markdown :deep(p) {
  margin: 0.5rem 0;
  color: var(--text-secondary);
}

/* 生成中状态 */
.generating {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0.75rem 1.25rem;
  border-top: 1px solid var(--glass-border);
  background: rgba(59, 130, 246, 0.05);
}

.generating .dot {
  width: 6px;
  height: 6px;
  background: var(--accent);
  border-radius: 50%;
  animation: bounce 1.4s infinite ease-in-out both;
}

.generating .dot:nth-child(1) { animation-delay: -0.32s; }
.generating .dot:nth-child(2) { animation-delay: -0.16s; }
.generating .dot:nth-child(3) { animation-delay: 0s; }

@keyframes bounce {
  0%, 80%, 100% { transform: scale(0); }
  40% { transform: scale(1); }
}

.generating .text {
  margin-left: 0.5rem;
  color: var(--accent);
  font-size: 0.8rem;
}

/* 操作按钮 */
.guide-actions {
  display: flex;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  border-top: 1px solid var(--glass-border);
  background: rgba(0, 0, 0, 0.1);
}

.secondary-btn,
.primary-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.secondary-btn {
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  color: var(--text-secondary);
}

.secondary-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
}

.primary-btn {
  background: var(--accent);
  border: none;
  color: white;
}

.primary-btn:hover:not(:disabled) {
  background: #2563eb;
}

.secondary-btn:disabled,
.primary-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 640px) {
  .guide-actions {
    flex-direction: column;
  }
  
  .secondary-btn,
  .primary-btn {
    width: 100%;
    justify-content: center;
  }
}
</style>
