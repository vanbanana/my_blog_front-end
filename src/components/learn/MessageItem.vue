<script setup lang="ts">
/**
 * MessageItem - 单条消息组件
 * 简洁的聊天气泡设计
 */
import { computed } from 'vue'
import { renderMarkdown } from '@/utils/markdown'
import type { Message } from '@/types/learn'

const props = defineProps<{
  message: Message
}>()

const isUser = computed(() => props.message.role === 'user')

const renderedContent = computed(() => {
  if (isUser.value) {
    return props.message.content
  }
  return renderMarkdown(props.message.content)
})
</script>

<template>
  <div class="message" :class="{ 'user': isUser, 'assistant': !isUser }">
    <div class="avatar">
      <svg v-if="isUser" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
      <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
        <circle cx="8" cy="14" r="1"/>
        <circle cx="16" cy="14" r="1"/>
      </svg>
    </div>
    <div class="content">
      <div class="role">{{ isUser ? '你' : 'AI' }}</div>
      <div v-if="isUser" class="text">{{ renderedContent }}</div>
      <div v-else class="text markdown" v-html="renderedContent"></div>
      <div v-if="message.isStreaming" class="typing">
        <span></span><span></span><span></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.message {
  display: flex;
  gap: 0.75rem;
  padding: 1rem;
  border-radius: 0.75rem;
  transition: background 0.2s;
}

.message.user {
  background: rgba(59, 130, 246, 0.08);
}

.message.assistant {
  background: var(--glass-bg);
}

.avatar {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 0.5rem;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.message.user .avatar {
  background: rgba(59, 130, 246, 0.15);
  border-color: rgba(59, 130, 246, 0.2);
  color: var(--accent);
}

.content {
  flex: 1;
  min-width: 0;
}

.role {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 0.375rem;
}

.text {
  color: var(--text-primary);
  line-height: 1.6;
  word-break: break-word;
}

/* Markdown 样式 */
.markdown :deep(h2) {
  font-size: 1.1rem;
  font-weight: 600;
  margin: 1rem 0 0.5rem;
  color: var(--text-primary);
}

.markdown :deep(h3) {
  font-size: 1rem;
  font-weight: 600;
  margin: 0.75rem 0 0.375rem;
  color: var(--text-primary);
}

.markdown :deep(ul),
.markdown :deep(ol) {
  padding-left: 1.25rem;
  margin: 0.5rem 0;
}

.markdown :deep(li) {
  margin: 0.25rem 0;
  color: var(--text-secondary);
}

.markdown :deep(p) {
  margin: 0.5rem 0;
}

.markdown :deep(code) {
  background: rgba(0, 0, 0, 0.3);
  padding: 0.125rem 0.375rem;
  border-radius: 0.25rem;
  font-family: 'Fira Code', monospace;
  font-size: 0.85em;
}

.markdown :deep(pre) {
  background: rgba(0, 0, 0, 0.3);
  padding: 1rem;
  border-radius: 0.5rem;
  overflow-x: auto;
  margin: 0.75rem 0;
}

.markdown :deep(pre code) {
  background: none;
  padding: 0;
}

/* 打字动画 */
.typing {
  display: flex;
  gap: 4px;
  margin-top: 0.5rem;
}

.typing span {
  width: 6px;
  height: 6px;
  background: var(--text-secondary);
  border-radius: 50%;
  animation: typing 1.4s infinite ease-in-out both;
}

.typing span:nth-child(1) { animation-delay: -0.32s; }
.typing span:nth-child(2) { animation-delay: -0.16s; }

@keyframes typing {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}
</style>
