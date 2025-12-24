<script setup lang="ts">
import { ref, onMounted } from 'vue'

interface Article {
  id: number
  title: string
  slug: string
  status: 'DRAFT' | 'PUBLISHED'
  publishedAt: string | null
  createdAt: string
}

const articles = ref<Article[]>([])
const loading = ref(true)
const isLoggedIn = ref(false)
const loginForm = ref({ email: '', password: '' })
const loginError = ref('')

const API_BASE = import.meta.env.VITE_API_URL || ''

onMounted(async () => {
  await checkAuth()
  if (isLoggedIn.value) {
    await loadArticles()
  }
})

async function checkAuth() {
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      credentials: 'include'
    })
    isLoggedIn.value = res.ok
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
      isLoggedIn.value = true
      await loadArticles()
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
  articles.value = []
}

async function loadArticles() {
  try {
    // 获取所有文章（包括草稿）- 需要后端支持
    const res = await fetch(`${API_BASE}/api/articles?all=true`, {
      credentials: 'include'
    })
    if (res.ok) {
      const data = await res.json()
      articles.value = data.data || []
    }
  } catch (error) {
    console.error('Failed to load articles:', error)
  }
}

async function deleteArticle(id: number) {
  if (!confirm('确定要删除这篇文章吗？')) return
  
  try {
    const res = await fetch(`${API_BASE}/api/articles/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    })
    if (res.ok) {
      articles.value = articles.value.filter(a => a.id !== id)
    }
  } catch (error) {
    console.error('Failed to delete:', error)
  }
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('zh-CN')
}
</script>

<template>
  <div class="admin-container">
    <!-- Login Form -->
    <div v-if="!isLoggedIn && !loading" class="login-card">
      <h2>管理员登录</h2>
      <form @submit.prevent="login">
        <div class="field">
          <label>邮箱</label>
          <input v-model="loginForm.email" type="email" required />
        </div>
        <div class="field">
          <label>密码</label>
          <input v-model="loginForm.password" type="password" required />
        </div>
        <p v-if="loginError" class="error">{{ loginError }}</p>
        <button type="submit" class="btn btn-primary">登录</button>
      </form>
    </div>

    <!-- Dashboard -->
    <div v-else-if="isLoggedIn" class="dashboard">
      <header class="dashboard-header">
        <h1>博客管理</h1>
        <div class="header-actions">
          <router-link to="/admin/articles/new" class="btn btn-primary">
            + 写文章
          </router-link>
          <button @click="logout" class="btn btn-secondary">退出</button>
        </div>
      </header>

      <section class="articles-section">
        <h2>文章列表</h2>
        <div class="articles-table">
          <table>
            <thead>
              <tr>
                <th>标题</th>
                <th>状态</th>
                <th>发布时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="article in articles" :key="article.id">
                <td>
                  <router-link :to="`/admin/articles/${article.id}`">
                    {{ article.title }}
                  </router-link>
                </td>
                <td>
                  <span class="status" :class="article.status.toLowerCase()">
                    {{ article.status === 'PUBLISHED' ? '已发布' : '草稿' }}
                  </span>
                </td>
                <td>{{ formatDate(article.publishedAt) }}</td>
                <td>
                  <router-link :to="`/admin/articles/${article.id}`" class="action-link">
                    编辑
                  </router-link>
                  <button @click="deleteArticle(article.id)" class="action-link delete">
                    删除
                  </button>
                </td>
              </tr>
              <tr v-if="articles.length === 0">
                <td colspan="4" class="empty">暂无文章，点击"写文章"开始创作</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <!-- Loading -->
    <div v-else class="loading">加载中...</div>
  </div>
</template>

<style scoped>
.admin-container {
  min-height: 100vh;
  background: #f3f4f6;
  padding: 20px;
}

.login-card {
  max-width: 400px;
  margin: 100px auto;
  background: white;
  padding: 32px;
  border-radius: 12px;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
}

.login-card h2 {
  margin-bottom: 24px;
  text-align: center;
}

.field {
  margin-bottom: 16px;
}

.field label {
  display: block;
  margin-bottom: 4px;
  font-size: 14px;
  color: #374151;
}

.field input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
}

.error {
  color: #ef4444;
  font-size: 14px;
  margin-bottom: 16px;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  text-decoration: none;
  display: inline-block;
}

.btn-primary {
  background: #3b82f6;
  color: white;
}

.btn-secondary {
  background: #e5e7eb;
  color: #374151;
}

.login-card .btn {
  width: 100%;
}

.dashboard {
  max-width: 1200px;
  margin: 0 auto;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.dashboard-header h1 {
  font-size: 24px;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.articles-section h2 {
  font-size: 18px;
  margin-bottom: 16px;
}

.articles-table {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 12px 16px;
  text-align: left;
  border-bottom: 1px solid #e5e7eb;
}

th {
  background: #f9fafb;
  font-weight: 500;
  color: #6b7280;
  font-size: 13px;
}

td a {
  color: #3b82f6;
  text-decoration: none;
}

.status {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.status.published {
  background: #d1fae5;
  color: #065f46;
}

.status.draft {
  background: #fef3c7;
  color: #92400e;
}

.action-link {
  color: #6b7280;
  margin-right: 12px;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
}

.action-link:hover {
  color: #3b82f6;
}

.action-link.delete:hover {
  color: #ef4444;
}

.empty {
  text-align: center;
  color: #9ca3af;
  padding: 40px !important;
}

.loading {
  text-align: center;
  padding: 100px;
  color: #6b7280;
}
</style>
