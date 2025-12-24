<script setup lang="ts">
import { ref, onMounted, provide } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const isLoggedIn = ref(false)
const loading = ref(true)
const loginForm = ref({ email: '', password: '' })
const loginError = ref('')
const currentUser = ref<{ email: string } | null>(null)

const API_BASE = import.meta.env.VITE_API_URL || ''

// 提供给子组件
provide('apiBase', API_BASE)
provide('isLoggedIn', isLoggedIn)

onMounted(async () => {
  await checkAuth()
})

async function checkAuth() {
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      credentials: 'include'
    })
    if (res.ok) {
      const data = await res.json()
      isLoggedIn.value = true
      currentUser.value = data.data // 后端返回 { data: user }
    }
  } catch {
    isLoggedIn.value = false
  }
  loading.value = false
}

async function login() {
  loginError.value = ''
  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(loginForm.value)
    })
    
    if (res.ok) {
      const data = await res.json()
      isLoggedIn.value = true
      currentUser.value = data.data // 后端返回 { data: user }
    } else {
      loginError.value = '邮箱或密码错误'
    }
  } catch {
    loginError.value = '登录失败，请检查网络'
  }
}

async function logout() {
  await fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include'
  })
  isLoggedIn.value = false
  currentUser.value = null
  router.push('/admin')
}

const menuItems = [
  { path: '/admin', icon: '📊', label: '仪表盘', exact: true },
  { path: '/admin/articles', icon: '📝', label: '文章管理' },
  { path: '/admin/bookmarks', icon: '🔖', label: '书签管理' },
  { path: '/admin/projects', icon: '🎨', label: '项目管理' },
  { path: '/admin/media', icon: '🖼️', label: '媒体库' },
]
</script>

<template>
  <div class="admin-layout">
    <!-- Login Form -->
    <div v-if="!isLoggedIn && !loading" class="login-wrapper">
      <div class="login-card">
        <div class="login-header">
          <span class="login-icon">🔐</span>
          <h2>管理员登录</h2>
        </div>
        <form @submit.prevent="login">
          <div class="field">
            <label>邮箱</label>
            <input v-model="loginForm.email" type="email" placeholder="admin@example.com" required />
          </div>
          <div class="field">
            <label>密码</label>
            <input v-model="loginForm.password" type="password" placeholder="••••••••" required />
          </div>
          <p v-if="loginError" class="error">{{ loginError }}</p>
          <button type="submit" class="btn btn-primary">登录</button>
        </form>
      </div>
    </div>

    <!-- Admin Panel -->
    <div v-else-if="isLoggedIn" class="admin-panel">
      <!-- Sidebar -->
      <aside class="sidebar">
        <div class="sidebar-header">
          <span class="logo">✨</span>
          <span class="title">博客后台</span>
        </div>
        
        <nav class="sidebar-nav">
          <router-link
            v-for="item in menuItems"
            :key="item.path"
            :to="item.path"
            class="nav-item"
            :class="{ active: item.exact ? $route.path === item.path : $route.path.startsWith(item.path) && item.path !== '/admin' }"
          >
            <span class="nav-icon">{{ item.icon }}</span>
            <span class="nav-label">{{ item.label }}</span>
          </router-link>
        </nav>
        
        <div class="sidebar-footer">
          <div class="user-info">
            <span class="user-avatar">👤</span>
            <span class="user-email">{{ currentUser?.email }}</span>
          </div>
          <button @click="logout" class="logout-btn">退出登录</button>
        </div>
      </aside>
      
      <!-- Main Content -->
      <main class="main-content">
        <router-view />
      </main>
    </div>

    <!-- Loading -->
    <div v-else class="loading-wrapper">
      <div class="loader"></div>
      <p>加载中...</p>
    </div>
  </div>
</template>


<style scoped>
.admin-layout {
  min-height: 100vh;
  background: #0f172a;
}

/* Login */
.login-wrapper {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
}

.login-card {
  width: 100%;
  max-width: 400px;
  background: rgba(30, 41, 59, 0.8);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  padding: 40px;
  border-radius: 16px;
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-icon {
  font-size: 3rem;
  display: block;
  margin-bottom: 16px;
}

.login-header h2 {
  color: white;
  font-size: 1.5rem;
}

.field {
  margin-bottom: 20px;
}

.field label {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
}

.field input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  transition: all 0.3s;
}

.field input:focus {
  outline: none;
  border-color: #3b82f6;
  background: rgba(255, 255, 255, 0.1);
}

.field input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.error {
  color: #f87171;
  font-size: 14px;
  margin-bottom: 16px;
  text-align: center;
}

.btn {
  width: 100%;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
}

.btn-primary {
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
}

/* Admin Panel */
.admin-panel {
  display: flex;
  min-height: 100vh;
}

/* Sidebar */
.sidebar {
  width: 240px;
  background: rgba(15, 23, 42, 0.95);
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: 100;
}

.sidebar-header {
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.logo {
  font-size: 1.5rem;
}

.title {
  font-size: 1.1rem;
  font-weight: 600;
  color: white;
}

.sidebar-nav {
  flex: 1;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.6);
  text-decoration: none;
  transition: all 0.2s;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.05);
  color: white;
}

.nav-item.active {
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.nav-icon {
  font-size: 1.1rem;
}

.nav-label {
  font-size: 14px;
}

.sidebar-footer {
  padding: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  padding: 8px;
}

.user-avatar {
  font-size: 1.2rem;
}

.user-email {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  overflow: hidden;
  text-overflow: ellipsis;
}

.logout-btn {
  width: 100%;
  padding: 10px;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 6px;
  color: #f87171;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
}

.logout-btn:hover {
  background: rgba(239, 68, 68, 0.2);
}

/* Main Content */
.main-content {
  flex: 1;
  margin-left: 240px;
  padding: 24px;
  background: #0f172a;
  min-height: 100vh;
}

/* Loading */
.loading-wrapper {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: rgba(255, 255, 255, 0.5);
}

.loader {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(59, 130, 246, 0.2);
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Responsive */
@media (max-width: 768px) {
  .sidebar {
    width: 64px;
  }
  
  .sidebar-header .title,
  .nav-label,
  .user-email {
    display: none;
  }
  
  .main-content {
    margin-left: 64px;
  }
}
</style>
