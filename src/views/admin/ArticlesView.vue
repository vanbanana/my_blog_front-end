<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'

const API_BASE = import.meta.env.VITE_API_URL || ''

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
const searchQuery = ref('')
const statusFilter = ref<'all' | 'PUBLISHED' | 'DRAFT'>('all')

onMounted(async () => {
  await loadArticles()
})

async function loadArticles() {
  try {
    const res = await fetch(`${API_BASE}/api/articles?all=true`, {
      credentials: 'include'
    })
    if (res.ok) {
      const data = await res.json()
      articles.value = data.data || []
    }
  } catch (error) {
    console.error('Failed to load articles:', error)
  } finally {
    loading.value = false
  }
}

const filteredArticles = computed(() => {
  return articles.value.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchQuery.value.toLowerCase())
    const matchesStatus = statusFilter.value === 'all' || article.status === statusFilter.value
    return matchesSearch && matchesStatus
  })
})

async function deleteArticle(id: number) {
  if (!confirm('确定要删除这篇文章吗？此操作不可恢复。')) return
  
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
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}
</script>

<template>
  <div class="articles-view">
    <header class="page-header">
      <div class="header-left">
        <h1>文章管理</h1>
        <span class="count">共 {{ articles.length }} 篇</span>
      </div>
      <router-link to="/admin/articles/new" class="btn btn-primary">
        <span>✏️</span> 写新文章
      </router-link>
    </header>

    <!-- Filters -->
    <div class="filters">
      <div class="search-box">
        <span class="search-icon">🔍</span>
        <input v-model="searchQuery" type="text" placeholder="搜索文章..." />
      </div>
      <div class="status-filter">
        <button 
          :class="{ active: statusFilter === 'all' }"
          @click="statusFilter = 'all'"
        >全部</button>
        <button 
          :class="{ active: statusFilter === 'PUBLISHED' }"
          @click="statusFilter = 'PUBLISHED'"
        >已发布</button>
        <button 
          :class="{ active: statusFilter === 'DRAFT' }"
          @click="statusFilter = 'DRAFT'"
        >草稿</button>
      </div>
    </div>

    <!-- Articles List -->
    <div class="articles-list">
      <div v-if="loading" class="loading">加载中...</div>
      <div v-else-if="filteredArticles.length === 0" class="empty">
        <span class="empty-icon">📝</span>
        <p>暂无文章</p>
        <router-link to="/admin/articles/new" class="btn btn-primary">开始写作</router-link>
      </div>
      <div v-else class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>标题</th>
              <th>状态</th>
              <th>创建时间</th>
              <th>发布时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="article in filteredArticles" :key="article.id">
              <td class="title-cell">
                <router-link :to="`/admin/articles/${article.id}`">
                  {{ article.title || '无标题' }}
                </router-link>
                <span class="slug">/{{ article.slug }}</span>
              </td>
              <td>
                <span class="status" :class="article.status.toLowerCase()">
                  {{ article.status === 'PUBLISHED' ? '已发布' : '草稿' }}
                </span>
              </td>
              <td class="date-cell">{{ formatDate(article.createdAt) }}</td>
              <td class="date-cell">{{ formatDate(article.publishedAt) }}</td>
              <td class="actions-cell">
                <router-link :to="`/admin/articles/${article.id}`" class="action-btn edit">
                  编辑
                </router-link>
                <a v-if="article.status === 'PUBLISHED'" :href="`/blog/${article.slug}`" target="_blank" class="action-btn view">
                  查看
                </a>
                <button @click="deleteArticle(article.id)" class="action-btn delete">
                  删除
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.articles-view {
  max-width: 1200px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.header-left {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.page-header h1 {
  font-size: 1.5rem;
  color: white;
}

.count {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.4);
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  text-decoration: none;
  transition: all 0.2s;
}

.btn-primary {
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
}

/* Filters */
.filters {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  flex: 1;
  max-width: 300px;
}

.search-icon {
  font-size: 14px;
}

.search-box input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: white;
  font-size: 14px;
}

.search-box input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.status-filter {
  display: flex;
  gap: 4px;
  background: rgba(30, 41, 59, 0.5);
  border-radius: 8px;
  padding: 4px;
}

.status-filter button {
  padding: 8px 16px;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
}

.status-filter button:hover {
  color: white;
}

.status-filter button.active {
  background: rgba(59, 130, 246, 0.3);
  color: #60a5fa;
}

/* Table */
.table-wrapper {
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  overflow: hidden;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 16px;
  text-align: left;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

th {
  background: rgba(0, 0, 0, 0.2);
  font-weight: 500;
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
}

tbody tr:hover {
  background: rgba(255, 255, 255, 0.02);
}

.title-cell a {
  color: white;
  text-decoration: none;
  font-weight: 500;
}

.title-cell a:hover {
  color: #60a5fa;
}

.slug {
  display: block;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.3);
  margin-top: 4px;
}

.status {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
}

.status.published {
  background: rgba(34, 197, 94, 0.2);
  color: #34d399;
}

.status.draft {
  background: rgba(251, 191, 36, 0.2);
  color: #fbbf24;
}

.date-cell {
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
}

.actions-cell {
  display: flex;
  gap: 8px;
}

.action-btn {
  padding: 6px 12px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  text-decoration: none;
  transition: all 0.2s;
}

.action-btn.edit {
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.action-btn.view {
  background: rgba(34, 197, 94, 0.2);
  color: #34d399;
}

.action-btn.delete {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
}

.action-btn:hover {
  filter: brightness(1.2);
}

/* Empty & Loading */
.loading, .empty {
  text-align: center;
  padding: 80px 20px;
  color: rgba(255, 255, 255, 0.4);
}

.empty-icon {
  font-size: 3rem;
  display: block;
  margin-bottom: 16px;
}

.empty p {
  margin-bottom: 20px;
}
</style>
