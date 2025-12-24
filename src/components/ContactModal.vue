<script setup lang="ts">
/**
 * 联系我对话框组件
 * macOS 风格的模态框，通过后端 API 发送邮件
 */
import { ref, watch } from 'vue'
import gsap from 'gsap'
import { api } from '@/utils/http'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

// 表单数据
const form = ref({
  name: '',  // 现在用于存储邮箱
  title: '',
  message: ''
})

// 状态
const status = ref<'idle' | 'sending' | 'success' | 'error'>('idle')
const errorMessage = ref('')

// 表单引用
const formRef = ref<HTMLFormElement | null>(null)
const modalRef = ref<HTMLDivElement | null>(null)

// 监听显示状态，添加动画
watch(() => props.visible, (newVal) => {
  if (newVal && modalRef.value) {
    gsap.fromTo(modalRef.value, 
      { opacity: 0, scale: 0.9, y: 20 },
      { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: 'back.out(1.7)' }
    )
  }
})

// 关闭对话框
function closeModal() {
  if (modalRef.value) {
    gsap.to(modalRef.value, {
      opacity: 0, scale: 0.9, y: 20, duration: 0.2, ease: 'power2.in',
      onComplete: () => {
        emit('close')
        resetForm()
      }
    })
  } else {
    emit('close')
    resetForm()
  }
}

// 重置表单
function resetForm() {
  form.value = { name: '', title: '', message: '' }
  status.value = 'idle'
  errorMessage.value = ''
}

// 发送邮件
async function sendEmail() {
  if (status.value === 'sending') return
  
  status.value = 'sending'
  
  try {
    const response = await api.post('/contact', {
      name: form.value.title,  // 主题作为名称
      email: form.value.name,  // 邮箱
      message: form.value.message
    }) as any
    
    if (response.success) {
      status.value = 'success'
      
      // 2秒后关闭
      setTimeout(() => {
        closeModal()
      }, 2000)
    } else {
      throw new Error(response.message)
    }
  } catch (error: any) {
    console.error('发送失败:', error)
    status.value = 'error'
    errorMessage.value = error?.response?.data?.message || error?.message || '发送失败，请稍后重试'
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="visible" class="modal-overlay" @click.self="closeModal">
        <div ref="modalRef" class="modal-container">
          <!-- 标题栏 -->
          <div class="modal-header">
            <div class="traffic-lights">
              <button class="light close" @click="closeModal"></button>
              <span class="light minimize"></span>
              <span class="light maximize"></span>
            </div>
            <h2 class="modal-title">联系我</h2>
          </div>

          <!-- 表单内容 -->
          <form ref="formRef" class="modal-body" @submit.prevent="sendEmail">
            <div class="form-group">
              <label for="name">邮箱</label>
              <input 
                id="name" 
                v-model="form.name" 
                type="email" 
                placeholder="your@email.com"
                required
              />
            </div>

            <div class="form-group">
              <label for="title">主题</label>
              <input 
                id="title" 
                v-model="form.title" 
                type="text" 
                placeholder="留言主题"
                required
              />
            </div>

            <div class="form-group">
              <label for="message">消息</label>
              <textarea 
                id="message" 
                v-model="form.message" 
                placeholder="想说点什么..."
                rows="4"
                required
              ></textarea>
            </div>

            <!-- 状态提示 -->
            <div v-if="status === 'success'" class="status-message success">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              发送成功！我会尽快回复你
            </div>

            <div v-if="status === 'error'" class="status-message error">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
              {{ errorMessage || '发送失败，请稍后重试' }}
            </div>

            <!-- 提交按钮 -->
            <button 
              type="submit" 
              class="submit-btn"
              :disabled="status === 'sending'"
            >
              <span v-if="status === 'sending'" class="loading-spinner"></span>
              <span v-else>发送消息</span>
            </button>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-container {
  width: 100%;
  max-width: 480px;
  background: rgba(30, 41, 59, 0.95);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 25px 50px rgba(0, 0, 0, 0.5);
}

/* macOS 标题栏 */
.modal-header {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.2);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.traffic-lights {
  display: flex;
  gap: 8px;
}

.light {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: none;
  cursor: default;
}

.light.close {
  background: #ff5f57;
  cursor: pointer;
}
.light.close:hover { background: #ff3b30; }
.light.minimize { background: #febc2e; }
.light.maximize { background: #28c840; }

.modal-title {
  flex: 1;
  text-align: center;
  font-size: 0.9rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.8);
  margin-right: 52px;
}

/* 表单内容 */
.modal-body {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 0.85rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.7);
}

.form-group input,
.form-group textarea {
  padding: 12px 14px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: white;
  font-size: 0.9rem;
  transition: all 0.2s ease;
  resize: none;
}

.form-group input::placeholder,
.form-group textarea::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: rgba(59, 130, 246, 0.5);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

/* 状态消息 */
.status-message {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  border-radius: 8px;
  font-size: 0.85rem;
}

.status-message.success {
  background: rgba(34, 197, 94, 0.1);
  color: #4ade80;
  border: 1px solid rgba(34, 197, 94, 0.2);
}

.status-message.error {
  background: rgba(239, 68, 68, 0.1);
  color: #f87171;
  border: 1px solid rgba(239, 68, 68, 0.2);
}

/* 提交按钮 */
.submit-btn {
  padding: 14px;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  border: none;
  border-radius: 8px;
  color: white;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(59, 130, 246, 0.4);
}

.submit-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* 加载动画 */
.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
