/**
 * 密钥认证服务
 * 管理用户密钥验证和存储
 */

import { ref, computed } from 'vue'

// 开发者调试密钥
const DEV_KEY = '800213ljk'

// 存储的有效密钥列表（localStorage 持久化）
const STORAGE_KEY = 'ai_assistant_keys'
const USER_KEY_STORAGE = 'ai_assistant_user_key'

// 当前用户密钥
export const userKey = ref<string>(localStorage.getItem(USER_KEY_STORAGE) || '')

// 是否已认证
export const isAuthenticated = computed(() => {
  if (!userKey.value) return false
  return validateKey(userKey.value)
})

/**
 * 获取所有有效密钥
 */
function getValidKeys(): string[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

/**
 * 保存密钥列表
 */
function saveKeys(keys: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(keys))
}

/**
 * 验证密钥是否有效
 */
export function validateKey(key: string): boolean {
  if (!key) return false
  
  // 开发者密钥
  if (key === DEV_KEY) return true
  
  // 用户购买的密钥
  const validKeys = getValidKeys()
  return validKeys.includes(key)
}

/**
 * 生成随机密钥
 */
export function generateKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  const segments = []
  for (let i = 0; i < 4; i++) {
    let segment = ''
    for (let j = 0; j < 4; j++) {
      segment += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    segments.push(segment)
  }
  return segments.join('-')
}

/**
 * 激活新密钥（用户支付后调用）
 */
export function activateKey(): string {
  const newKey = generateKey()
  const keys = getValidKeys()
  keys.push(newKey)
  saveKeys(keys)
  
  // 自动设置为当前用户密钥
  setUserKey(newKey)
  
  return newKey
}

/**
 * 设置用户密钥
 */
export function setUserKey(key: string) {
  userKey.value = key
  localStorage.setItem(USER_KEY_STORAGE, key)
}

/**
 * 清除用户密钥
 */
export function clearUserKey() {
  userKey.value = ''
  localStorage.removeItem(USER_KEY_STORAGE)
}

/**
 * 尝试使用密钥登录
 */
export function login(key: string): boolean {
  if (validateKey(key)) {
    setUserKey(key)
    return true
  }
  return false
}

/**
 * 登出
 */
export function logout() {
  clearUserKey()
}
