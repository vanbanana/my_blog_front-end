<script setup lang="ts">
/**
 * PaymentModal - 支付/激活弹窗组件
 */
import { ref, computed } from 'vue'
import { login, activateKey, isAuthenticated, userKey } from '@/services/auth.service'
import wechatPay from '@/imgs/微信支付.jpg'
import alipay from '@/imgs/支付宝支付.jpg'

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'authenticated'): void
}>()

const activeTab = ref<'login' | 'purchase'>('login')
const inputKey = ref('')
const error = ref('')
const showSuccess = ref(false)
const generatedKey = ref('')
const paymentMethod = ref<'wechat' | 'alipay'>('wechat')

const currentQRCode = computed(() => 
  paymentMethod.value === 'wechat' ? wechatPay : alipay
)

function handleLogin() {
  error.value = ''
  if (!inputKey.value.trim()) {
    error.value = '请输入密钥'
    return
  }
  
  if (login(inputKey.value.trim())) {
    emit('authenticated')
    emit('close')
  } else {
    error.value = '密钥无效，请检查后重试'
  }
}

function handlePaymentComplete() {
  // 用户确认支付完成，生成密钥
  const newKey = activateKey()
  generatedKey.value = newKey
  showSuccess.value = true
}

function copyKey() {
  navigator.clipboard.writeText(generatedKey.value)
}

function handleSuccessClose() {
  emit('authenticated')
  emit('close')
}
</script>

<template>
  <div class="modal-overlay" @click.self="emit('close')">
    <div class="modal-container">
      <!-- 关闭按钮 -->
      <button class="close-btn" @click="emit('close')">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/>
          <line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>

      <!-- 成功界面 -->
      <div v-if="showSuccess" class="success-view">
        <div class="success-icon">🎉</div>
        <h2>激活成功！</h2>
        <p>您的专属密钥已生成，请妥善保存</p>
        <div class="key-display">
          <code>{{ generatedKey }}</code>
          <button class="copy-btn" @click="copyKey">复制</button>
        </div>
        <p class="key-hint">此密钥可用于后续登录，请截图或复制保存</p>
        <button class="btn-primary full-width" @click="handleSuccessClose">
          开始使用
        </button>
      </div>

      <!-- 登录/购买界面 -->
      <template v-else>
        <div class="modal-header">
          <h2>🔐 AI 助手激活</h2>
          <p>输入密钥或购买激活码以使用 AI 功能</p>
        </div>

        <!-- Tab 切换 -->
        <div class="tab-switcher">
          <button 
            class="tab-btn" 
            :class="{ active: activeTab === 'login' }"
            @click="activeTab = 'login'"
          >
            已有密钥
          </button>
          <button 
            class="tab-btn" 
            :class="{ active: activeTab === 'purchase' }"
            @click="activeTab = 'purchase'"
          >
            购买激活
          </button>
        </div>

        <!-- 登录表单 -->
        <div v-if="activeTab === 'login'" class="tab-content">
          <div class="input-group">
            <label>输入您的密钥</label>
            <input 
              v-model="inputKey"
              type="text"
              placeholder="例如：XXXX-XXXX-XXXX-XXXX"
              @keydown.enter="handleLogin"
            />
          </div>
          <p v-if="error" class="error-text">{{ error }}</p>
          <button class="btn-primary full-width" @click="handleLogin">
            验证并登录
          </button>
        </div>

        <!-- 购买界面 -->
        <div v-if="activeTab === 'purchase'" class="tab-content">
          <div class="payment-methods">
            <button 
              class="payment-btn"
              :class="{ active: paymentMethod === 'wechat' }"
              @click="paymentMethod = 'wechat'"
            >
              <span class="payment-icon">💚</span>
              微信支付
            </button>
            <button 
              class="payment-btn"
              :class="{ active: paymentMethod === 'alipay' }"
              @click="paymentMethod = 'alipay'"
            >
              <span class="payment-icon">💙</span>
              支付宝
            </button>
          </div>

          <div class="qr-container">
            <img :src="currentQRCode" alt="支付二维码" class="qr-code" />
            <p class="qr-hint">扫码支付后点击下方按钮</p>
          </div>

          <button class="btn-primary full-width" @click="handlePaymentComplete">
            我已完成支付
          </button>
          
          <p class="purchase-note">
            支付完成后将自动生成您的专属密钥
          </p>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-container {
  position: relative;
  width: 100%;
  max-width: 420px;
  background: rgba(24, 24, 27, 0.98);
  border: 1px solid var(--glass-border);
  border-radius: 1.25rem;
  padding: 2rem;
  box-shadow: 0 25px 50px rgba(0, 0, 0, 0.5);
}

.close-btn {
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: none;
  border: none;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 0.25rem;
  transition: color 0.2s;
}

.close-btn:hover {
  color: var(--text-primary);
}

.modal-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.modal-header h2 {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}

.modal-header p {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

/* Tab 切换 */
.tab-switcher {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  background: rgba(255, 255, 255, 0.05);
  padding: 0.25rem;
  border-radius: 0.75rem;
}

.tab-btn {
  flex: 1;
  padding: 0.625rem 1rem;
  background: transparent;
  border: none;
  border-radius: 0.5rem;
  color: var(--text-secondary);
  font-size: 0.9rem;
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
}

/* 表单 */
.tab-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.input-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.input-group label {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.input-group input {
  padding: 0.875rem 1rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--glass-border);
  border-radius: 0.625rem;
  color: var(--text-primary);
  font-size: 1rem;
  font-family: monospace;
  letter-spacing: 0.05em;
}

.input-group input:focus {
  outline: none;
  border-color: var(--accent);
}

.error-text {
  color: #ef4444;
  font-size: 0.85rem;
  margin: 0;
}

/* 支付方式 */
.payment-methods {
  display: flex;
  gap: 0.75rem;
}

.payment-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--glass-border);
  border-radius: 0.625rem;
  color: var(--text-secondary);
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.2s;
}

.payment-btn.active {
  border-color: var(--accent);
  background: rgba(59, 130, 246, 0.1);
  color: var(--text-primary);
}

.payment-icon {
  font-size: 1.25rem;
}

/* 二维码 */
.qr-container {
  text-align: center;
  padding: 1rem;
  background: white;
  border-radius: 0.75rem;
}

.qr-code {
  width: 200px;
  height: 200px;
  object-fit: contain;
}

.qr-hint {
  color: #666;
  font-size: 0.8rem;
  margin-top: 0.5rem;
  margin-bottom: 0;
}

.purchase-note {
  text-align: center;
  color: var(--text-secondary);
  font-size: 0.8rem;
  margin: 0;
}

/* 按钮 */
.full-width {
  width: 100%;
}

/* 成功界面 */
.success-view {
  text-align: center;
}

.success-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.success-view h2 {
  font-size: 1.5rem;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}

.success-view > p {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
}

.key-display {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.2);
  border-radius: 0.75rem;
  margin-bottom: 0.75rem;
}

.key-display code {
  flex: 1;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--accent);
  letter-spacing: 0.1em;
}

.copy-btn {
  padding: 0.375rem 0.75rem;
  background: var(--accent);
  border: none;
  border-radius: 0.375rem;
  color: white;
  font-size: 0.8rem;
  cursor: pointer;
}

.key-hint {
  font-size: 0.8rem;
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
}
</style>
