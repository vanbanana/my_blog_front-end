<script setup lang="ts">
/**
 * InputArea - 输入区域组件
 * 实现输入框、发送按钮、模型选择器
 */
import { ref, computed } from 'vue'
import { isValidInput } from '@/utils/validation'
import { availableModels, currentModel, setCurrentModel } from '@/config/llm.config'

const props = defineProps<{
  disabled?: boolean
  isLoading?: boolean
  placeholder?: string
}>()

const emit = defineEmits<{
  (e: 'submit', topic: string): void
}>()

const inputValue = ref('')
const _inputRef = ref<HTMLInputElement | null>(null)
const isShaking = ref(false)
const showModelDropdown = ref(false)

const selectedModel = computed(() => {
  const found = availableModels.find(m => m.id === currentModel.value)
  return found ?? availableModels[0]
})

function handleSubmit() {
  const trimmedValue = inputValue.value.trim()
  
  if (!isValidInput(trimmedValue)) {
    isShaking.value = true
    setTimeout(() => {
      isShaking.value = false
    }, 500)
    return
  }
  
  emit('submit', trimmedValue)
  inputValue.value = ''
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    handleSubmit()
  }
}

function selectModel(modelId: string) {
  setCurrentModel(modelId)
  showModelDropdown.value = false
}

function toggleDropdown() {
  if (!props.disabled && !props.isLoading) {
    showModelDropdown.value = !showModelDropdown.value
  }
}

// 点击外部关闭下拉菜单
function handleClickOutside(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (!target.closest('.model-selector')) {
    showModelDropdown.value = false
  }
}
</script>

<template>
  <div class="input-area" @click="handleClickOutside">
    <div class="input-container">
      <!-- 模型选择器 -->
      <div class="model-selector" :class="{ disabled: disabled || isLoading }">
        <button 
          class="model-btn"
          :disabled="disabled || isLoading"
          @click.stop="toggleDropdown"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3"/>
            <path d="M12 1v6m0 6v10"/>
            <path d="M1 12h6m6 0h10"/>
          </svg>
          <span class="model-name">{{ selectedModel?.name || 'GLM-4 Flash' }}</span>
          <svg class="chevron" :class="{ open: showModelDropdown }" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>
        
        <!-- 下拉菜单 -->
        <Transition name="dropdown">
          <div v-if="showModelDropdown" class="model-dropdown">
            <button
              v-for="model in availableModels"
              :key="model.id"
              class="model-option"
              :class="{ active: model.id === currentModel }"
              @click.stop="selectModel(model.id)"
            >
              <span class="option-name">{{ model.name }}</span>
              <span class="option-desc">{{ model.description }}</span>
              <svg v-if="model.id === currentModel" class="check-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </button>
          </div>
        </Transition>
      </div>

      <!-- 输入框 -->
      <div class="input-wrapper" :class="{ shaking: isShaking }">
        <input
          ref="inputRef"
          v-model="inputValue"
          type="text"
          class="topic-input"
          :placeholder="placeholder || '输入你想学习的主题，如：Vue 3、机器学习、TypeScript...'"
          :disabled="disabled || isLoading"
          @keydown="handleKeydown"
        />
        <button
          class="submit-btn"
          :disabled="disabled || isLoading"
          @click="handleSubmit"
        >
          <span v-if="isLoading" class="loading-spinner"></span>
          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>
    </div>
    
    <p v-if="disabled && !isLoading" class="input-hint">
      完成当前学习流程后可开始新的学习
    </p>
  </div>
</template>

<style scoped>
.input-area {
  padding: 1rem 1.5rem 1.5rem;
  background: linear-gradient(to top, rgba(15, 23, 42, 0.95), transparent);
}

.input-container {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  max-width: 800px;
  margin: 0 auto;
}

/* 模型选择器 */
.model-selector {
  position: relative;
  flex-shrink: 0;
}

.model-selector.disabled {
  opacity: 0.5;
  pointer-events: none;
}

.model-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 0.875rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--glass-border);
  border-radius: 0.625rem;
  color: var(--text-secondary);
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.model-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
  border-color: rgba(255, 255, 255, 0.2);
}

.model-name {
  font-weight: 500;
}

.chevron {
  transition: transform 0.2s ease;
}

.chevron.open {
  transform: rotate(180deg);
}

.model-dropdown {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  min-width: 200px;
  background: rgba(24, 24, 27, 0.98);
  border: 1px solid var(--glass-border);
  border-radius: 0.75rem;
  padding: 0.5rem;
  box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(16px);
  z-index: 100;
}

.model-option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.625rem 0.75rem;
  background: transparent;
  border: none;
  border-radius: 0.5rem;
  color: var(--text-secondary);
  text-align: left;
  cursor: pointer;
  transition: all 0.15s ease;
}

.model-option:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-primary);
}

.model-option.active {
  background: rgba(59, 130, 246, 0.15);
  color: var(--accent);
}

.option-name {
  font-weight: 500;
  font-size: 0.9rem;
}

.option-desc {
  font-size: 0.75rem;
  opacity: 0.7;
  margin-left: auto;
}

.check-icon {
  color: var(--accent);
  flex-shrink: 0;
}

/* 下拉动画 */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.2s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

/* 输入框 */
.input-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--glass-border);
  border-radius: 0.75rem;
  transition: all 0.2s ease;
}

.input-wrapper:focus-within {
  border-color: var(--accent);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.input-wrapper.shaking {
  animation: shake 0.5s ease-in-out;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  10%, 30%, 50%, 70%, 90% { transform: translateX(-4px); }
  20%, 40%, 60%, 80% { transform: translateX(4px); }
}

.topic-input {
  flex: 1;
  padding: 0.75rem 1rem;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 0.95rem;
}

.topic-input:focus {
  outline: none;
}

.topic-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.topic-input::placeholder {
  color: var(--text-secondary);
  opacity: 0.7;
}

.submit-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  margin-right: 4px;
  background: var(--accent);
  border: none;
  border-radius: 0.5rem;
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
}

.submit-btn:hover:not(:disabled) {
  background: #2563eb;
  transform: scale(1.05);
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.loading-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.input-hint {
  text-align: center;
  color: var(--text-secondary);
  font-size: 0.8rem;
  margin-top: 0.75rem;
  opacity: 0.8;
}

/* 移动端适配 */
@media (max-width: 640px) {
  .input-container {
    flex-direction: column;
    gap: 0.5rem;
  }
  
  .model-selector {
    width: 100%;
  }
  
  .model-btn {
    width: 100%;
    justify-content: center;
  }
  
  .model-dropdown {
    width: 100%;
    bottom: auto;
    top: calc(100% + 8px);
  }
  
  .input-wrapper {
    width: 100%;
  }
}
</style>
