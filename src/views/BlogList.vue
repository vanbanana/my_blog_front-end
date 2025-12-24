<script setup lang="ts">
/**
 * 博客文章列表页 - Bento Grid 风格
 * 
 * 特点：
 * - 双栏布局：左侧文章列表 + 右侧 Sticky 侧边栏
 * - 分类过滤 + 标签云
 * - 深色玻璃卡片风格
 */

import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../utils/http'
import { getMediaUrl } from '../utils/media'

// 新后端文章类型
interface Article {
  id: number
  title: string
  slug: string
  summary: string | null
  content: string | null
  category: string | null
  tags: string[] | null
  status: 'DRAFT' | 'PUBLISHED'
  publishedAt: string | null
  createdAt: string
  cover: {
    id: number
    url: string
    thumbnailUrl?: string
    smallUrl?: string
    mediumUrl?: string
  } | null
}

// ========== 数据 ==========
const articles = ref<Article[]>([])
const loading = ref(true)
const selectedCategory = ref<string>('all')
const searchQuery = ref('')

onMounted(async () => {
  try {
    // 使用新后端 API
    const res = await api.get<Article[]>('/articles')
    articles.value = res.data
  } catch (error) {
    console.error('Failed to fetch articles:', error)
  } finally {
    loading.value = false
  }
})

// ========== 分类列表 ==========
const categories = computed(() => {
  const cats = new Set<string>()
  articles.value.forEach((article) => {
    const cat = article.category || '未分类'
    cats.add(cat)
  })
  return ['all', ...Array.from(cats)]
})

// ========== 标签云 ==========
const allTags = computed(() => {
  const tags = new Set<string>()
  articles.value.forEach((article) => {
    const articleTags = article.tags || []
    if (Array.isArray(articleTags)) {
      articleTags.forEach((t: string) => tags.add(t))
    }
  })
  return Array.from(tags).slice(0, 12) // 最多显示 12 个
})

// ========== 过滤文章 ==========
const filteredArticles = computed(() => {
  let result = articles.value
  
  // 搜索过滤
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase().trim()
    result = result.filter((article) => {
      const title = article.title?.toLowerCase() || ''
      const category = article.category?.toLowerCase() || ''
      const summary = article.summary?.toLowerCase() || ''
      const tags = (article.tags || []).join(' ').toLowerCase()
      return title.includes(query) || category.includes(query) || summary.includes(query) || tags.includes(query)
    })
  }
  
  // 分类过滤
  if (selectedCategory.value !== 'all') {
    result = result.filter((article) => {
      const cat = article.category || '未分类'
      return cat === selectedCategory.value
    })
  }
  
  return result
})

// ========== 工具函数 ==========
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '未发布'
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function estimateReadTime(content: any): number {
  // 简单估算：假设每分钟阅读 300 字
  let text = ''
  if (typeof content === 'string') {
    text = content
  } else if (Array.isArray(content)) {
    text = JSON.stringify(content)
  }
  const words = text.length
  return Math.max(1, Math.ceil(words / 300))
}

function getCategoryLabel(cat: string): string {
  return cat === 'all' ? '全部文章' : cat
}

// 标签颜色
const tagColors = [
  'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'bg-pink-500/20 text-pink-400 border-pink-500/30',
  'bg-green-500/20 text-green-400 border-green-500/30',
  'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
]

function getTagColor(index: number): string {
  return tagColors[index % tagColors.length] ?? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
}
</script>

<template>
  <div class="blog-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <h1 class="page-title">博客文章</h1>
      <p class="page-desc">记录技术成长，分享学习心得</p>
      
      <!-- 搜索框 -->
      <div class="search-box">
        <svg class="search-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="搜索文章标题、分类、标签..." 
          class="search-input"
        />
        <button v-if="searchQuery" @click="searchQuery = ''" class="search-clear">✕</button>
      </div>
    </div>

    <!-- 双栏布局 -->
    <div class="blog-layout">
      <!-- 左侧：文章列表 -->
      <main class="main-content">
        <!-- 加载状态 -->
        <div v-if="loading" class="loading-state">
          <div class="loader"></div>
          <p>加载文章中...</p>
        </div>

        <!-- 空状态 -->
        <div v-else-if="filteredArticles.length === 0" class="empty-state">
          <span class="empty-icon">📝</span>
          <p>暂无文章</p>
        </div>

        <!-- 文章列表 -->
        <div v-else class="articles-list">
          <RouterLink
            v-for="article in filteredArticles"
            :key="article.id"
            :to="`/blog/${article.slug}`"
            class="article-card"
          >
            <!-- 封面图 -->
            <div class="article-cover">
              <img
                v-if="article.cover"
                :src="getMediaUrl(article.cover?.url)"
                :alt="article.title"
              />
              <div v-else class="cover-placeholder">
                <span>📄</span>
              </div>
            </div>

            <!-- 文章信息 -->
            <div class="article-info">
              <h2 class="article-title">{{ article.title }}</h2>
              <p class="article-summary">{{ article.summary }}</p>
              
              <!-- 标签 -->
              <div v-if="article.tags && article.tags.length > 0" class="article-tags">
                <span 
                  v-for="(tag, idx) in article.tags.slice(0, 3)" 
                  :key="tag" 
                  class="article-tag"
                  :class="getTagColor(idx)"
                >
                  {{ tag }}
                </span>
              </div>

              <!-- 元信息 -->
              <div class="article-meta">
                <span class="meta-item">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  {{ formatDate(article.publishedAt) }}
                </span>
                <span class="meta-item">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {{ estimateReadTime(article.content) }} 分钟阅读
                </span>
              </div>

              <!-- 阅读更多 -->
              <span class="read-more">
                阅读全文
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </span>
            </div>
          </RouterLink>
        </div>
      </main>

      <!-- 右侧：侧边栏 -->
      <aside class="sidebar">
        <div class="sidebar-sticky">
          <!-- 分类模块 -->
          <div class="sidebar-card">
            <h3 class="sidebar-title">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h7" />
              </svg>
              分类
            </h3>
            <nav class="category-nav">
              <button
                v-for="cat in categories"
                :key="cat"
                class="category-item"
                :class="{ active: selectedCategory === cat }"
                @click="selectedCategory = cat"
              >
                <span class="category-indicator"></span>
                <span class="category-label">{{ getCategoryLabel(cat) }}</span>
                <span class="category-count">
                  {{ cat === 'all' ? articles.length : articles.filter(a => (a.category || '未分类') === cat).length }}
                </span>
              </button>
            </nav>
          </div>

          <!-- 标签云 -->
          <div v-if="allTags.length > 0" class="sidebar-card">
            <h3 class="sidebar-title">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              标签
            </h3>
            <div class="tags-cloud">
              <span
                v-for="(tag, index) in allTags"
                :key="tag"
                class="tag-item"
                :class="getTagColor(index)"
              >
                {{ tag }}
              </span>
            </div>
          </div>

          <!-- 统计信息 -->
          <div class="sidebar-card stats-card">
            <div class="stat-row">
              <span class="stat-label">文章总数</span>
              <span class="stat-value">{{ articles.length }}</span>
            </div>
            <div class="stat-row">
              <span class="stat-label">分类数量</span>
              <span class="stat-value">{{ categories.length - 1 }}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.blog-page {
  min-height: 80vh;
}

/* ========== 页面标题 ========== */
.page-header {
  text-align: center;
  margin-bottom: 48px;
}

.page-title {
  font-size: 2.5rem;
  font-weight: 700;
  color: white;
  margin-bottom: 8px;
}

.page-desc {
  color: rgba(148, 163, 184, 0.7);
  font-size: 1rem;
}

/* 搜索框 */
.search-box {
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: 500px;
  margin: 24px auto 0;
  padding: 12px 20px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 50px;
  transition: all 0.3s ease;
}

.search-box:focus-within {
  border-color: rgba(59, 130, 246, 0.5);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 0 20px rgba(59, 130, 246, 0.1);
}

.search-icon {
  width: 20px;
  height: 20px;
  color: rgba(148, 163, 184, 0.5);
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: white;
  font-size: 0.95rem;
}

.search-input::placeholder {
  color: rgba(148, 163, 184, 0.4);
}

.search-clear {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: rgba(255, 255, 255, 0.5);
  width: 24px;
  height: 24px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.search-clear:hover {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

/* ========== 双栏布局 ========== */
.blog-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
}

@media (min-width: 1024px) {
  .blog-layout {
    grid-template-columns: 1fr 300px;
  }
}

/* ========== 主内容区 ========== */
.main-content {
  min-width: 0;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 300px;
  gap: 16px;
  color: rgba(148, 163, 184, 0.6);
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

.empty-icon {
  font-size: 3rem;
}

/* ========== 文章列表 ========== */
.articles-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* ========== 文章卡片 ========== */
.article-card {
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 20px;
  overflow: hidden;
  text-decoration: none;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

@media (min-width: 640px) {
  .article-card {
    flex-direction: row;
  }
}

.article-card:hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(59, 130, 246, 0.4);
  transform: translateY(-4px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3), 0 0 30px rgba(59, 130, 246, 0.1);
}

/* 封面图 */
.article-cover {
  width: 100%;
  height: 200px;
  overflow: hidden;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .article-cover {
    width: 280px;
    height: auto;
    min-height: 200px;
  }
}

.article-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.article-card:hover .article-cover img {
  transform: scale(1.05);
}

.cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(51, 65, 85, 0.8) 100%);
  font-size: 3rem;
}

/* 文章信息 */
.article-info {
  flex: 1;
  padding: 24px;
  display: flex;
  flex-direction: column;
}

.article-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: white;
  margin-bottom: 8px;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.article-summary {
  font-size: 0.9rem;
  color: rgba(148, 163, 184, 0.8);
  line-height: 1.6;
  margin-bottom: 12px;
  flex: 1;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* 文章标签 */
.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.article-tag {
  padding: 2px 10px;
  font-size: 0.7rem;
  border-radius: 9999px;
  border: 1px solid;
}

/* 元信息 */
.article-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  color: rgba(148, 163, 184, 0.6);
}

/* 阅读更多 */
.read-more {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: #3b82f6;
  font-weight: 500;
  transition: gap 0.3s ease;
}

.article-card:hover .read-more {
  gap: 10px;
}

/* ========== 侧边栏 ========== */
.sidebar {
  display: none;
}

@media (min-width: 1024px) {
  .sidebar {
    display: block;
  }
}

.sidebar-sticky {
  position: sticky;
  top: 100px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* 侧边栏卡片 */
.sidebar-card {
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 20px;
  padding: 20px;
}

.sidebar-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  color: rgba(148, 163, 184, 0.7);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 16px;
}

/* 分类导航 */
.category-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.category-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: transparent;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
}

.category-item:hover {
  background: rgba(255, 255, 255, 0.05);
}

.category-item.active {
  background: rgba(59, 130, 246, 0.15);
}

.category-indicator {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(148, 163, 184, 0.3);
  transition: all 0.2s ease;
}

.category-item.active .category-indicator {
  background: #3b82f6;
  box-shadow: 0 0 8px rgba(59, 130, 246, 0.5);
}

.category-label {
  flex: 1;
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.8);
}

.category-item.active .category-label {
  color: white;
  font-weight: 500;
}

.category-count {
  font-size: 0.75rem;
  color: rgba(148, 163, 184, 0.5);
  padding: 2px 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 9999px;
}

/* 标签云 */
.tags-cloud {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-item {
  padding: 4px 12px;
  font-size: 0.75rem;
  border-radius: 9999px;
  border: 1px solid;
  cursor: pointer;
  transition: all 0.2s ease;
}

.tag-item:hover {
  transform: scale(1.05);
}

/* 统计卡片 */
.stats-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-label {
  font-size: 0.85rem;
  color: rgba(148, 163, 184, 0.7);
}

.stat-value {
  font-size: 1.25rem;
  font-weight: 600;
  color: white;
}
</style>
