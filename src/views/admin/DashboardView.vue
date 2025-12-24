<script setup lang="ts">
import { ref, onMounted } from 'vue'

const API_BASE = import.meta.env.VITE_API_URL || ''

const stats = ref({
  articles: { total: 0, published: 0, draft: 0 },
  bookmarks: 0,
  projects: 0,
  media: 0
})
const recentArticles = ref<any[]>([])
const loading = ref(true)

onMounted(async () => {
  await loadStats()
})

async function loadStats() {
  try {
    const [articlesRes, bookmarksRes, projectsRes] = await Promise.all([
      fetch(`${API_BASE}/api/articles?all=true`, { credentials: 'include' }),
      fetch(`${API_BASE}/api/bookmarks`, { credentials: 'include' }),
      fetch(`${API_BASE}/api/projects`, { credentials: 'include' })
    ])

    if (articlesRes.ok) {
      const data = await articlesRes.json()
      const articles = data.data || []
      stats.value.articles.total = articles.length
      stats.value.articles.published = articles.filter((a: any) => a.status === 'PUBLISHED').length
      stats.value.articles.draft = articles.filter((a: any) => a.status === 'DRAFT').length
      recentArticles.value = articles.slice(0, 5)
    }

    if (bookmarksRes.ok) {
      const data = await bookmarksRes.json()
      // 书签是按分类分组的对象
      const grouped = data.data || {}
      stats.value.bookmarks = Object.values(grouped).flat().length
    }

    if (projectsRes.ok) {
      const data = await projectsRes.json()
      stats.value.projects = (data.data || []).length
    }
  } catch (error) {
    console.error('Failed to load stats:', error)
  } finally {
    loading.value = false
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('zh-CN')
}
</script>

<template>
  <div class="dashboard">
    <header class="page-header">
      <h1>仪表盘</h1>
      <p class="subtitle">欢迎回来！这是你的博客概览</p>
    </header>

    <!-- Stats Cards -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon articles">📝</div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.articles.total }}</span>
          <span class="stat-label">文章总数</span>
        </div>
        <div class="stat-detail">
          <span class="published">{{ stats.articles.published }} 已发布</span>
          <span class="draft">{{ stats.articles.draft }} 草稿</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon bookmarks">🔖</div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.bookmarks }}</span>
          <span class="stat-label">书签数量</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon projects">🎨</div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.projects }}</span>
          <span class="stat-label">项目数量</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon media">🖼️</div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.media }}</span>
          <span class="stat-label">媒体文件</span>
        </div>
      </div>
    </div>

    <!-- Quick Actions -->
    <section class="quick-actions">
      <h2>快捷操作</h2>
      <div class="actions-grid">
        <router-link to="/admin/articles/new" class="action-card">
          <span class="action-icon">✏️</span>
          <span class="action-label">写新文章</span>
        </router-link>
        <router-link to="/admin/bookmarks" class="action-card">
          <span class="action-icon">➕</span>
          <span class="action-label">添加书签</span>
        </router-link>
        <router-link to="/admin/projects" class="action-card">
          <span class="action-icon">🚀</span>
          <span class="action-label">添加项目</span>
        </router-link>
        <router-link to="/admin/media" class="action-card">
          <span class="action-icon">📤</span>
          <span class="action-label">上传媒体</span>
        </router-link>
      </div>
    </section>

    <!-- Recent Articles -->
    <section class="recent-section">
      <div class="section-header">
        <h2>最近文章</h2>
        <router-link to="/admin/articles" class="view-all">查看全部 →</router-link>
      </div>
      <div class="recent-list">
        <div v-if="loading" class="loading">加载中...</div>
        <div v-else-if="recentArticles.length === 0" class="empty">
          暂无文章，<router-link to="/admin/articles/new">开始写作</router-link>
        </div>
        <div v-else v-for="article in recentArticles" :key="article.id" class="recent-item">
          <div class="item-info">
            <router-link :to="`/admin/articles/${article.id}`" class="item-title">
              {{ article.title }}
            </router-link>
            <span class="item-date">{{ formatDate(article.createdAt) }}</span>
          </div>
          <span class="item-status" :class="article.status.toLowerCase()">
            {{ article.status === 'PUBLISHED' ? '已发布' : '草稿' }}
          </span>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.dashboard {
  max-width: 1200px;
}

.page-header {
  margin-bottom: 32px;
}

.page-header h1 {
  font-size: 1.75rem;
  color: white;
  margin-bottom: 8px;
}

.subtitle {
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
}

/* Stats Grid */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 40px;
}

.stat-card {
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
}

.stat-icon.articles { background: rgba(59, 130, 246, 0.2); }
.stat-icon.bookmarks { background: rgba(245, 158, 11, 0.2); }
.stat-icon.projects { background: rgba(168, 85, 247, 0.2); }
.stat-icon.media { background: rgba(34, 197, 94, 0.2); }

.stat-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: white;
}

.stat-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.5);
}

.stat-detail {
  display: flex;
  gap: 16px;
  font-size: 13px;
}

.stat-detail .published { color: #34d399; }
.stat-detail .draft { color: #fbbf24; }

/* Quick Actions */
.quick-actions {
  margin-bottom: 40px;
}

.quick-actions h2 {
  font-size: 1.1rem;
  color: white;
  margin-bottom: 16px;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.action-card {
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  transition: all 0.2s;
}

.action-card:hover {
  background: rgba(59, 130, 246, 0.1);
  border-color: rgba(59, 130, 246, 0.3);
  transform: translateY(-2px);
}

.action-icon {
  font-size: 1.5rem;
}

.action-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

/* Recent Section */
.recent-section {
  background: rgba(30, 41, 59, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  padding: 24px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.section-header h2 {
  font-size: 1.1rem;
  color: white;
}

.view-all {
  font-size: 13px;
  color: #60a5fa;
  text-decoration: none;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.recent-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 8px;
}

.item-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.item-title {
  color: white;
  text-decoration: none;
  font-size: 14px;
}

.item-title:hover {
  color: #60a5fa;
}

.item-date {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}

.item-status {
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 12px;
}

.item-status.published {
  background: rgba(34, 197, 94, 0.2);
  color: #34d399;
}

.item-status.draft {
  background: rgba(251, 191, 36, 0.2);
  color: #fbbf24;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: rgba(255, 255, 255, 0.4);
}

.empty a {
  color: #60a5fa;
}
</style>
