<script setup lang="ts">
/**
 * 文章详情页 - 沉浸式阅读体验
 * 集成 Inspira UI TracingBeam 组件
 */

import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWindowScroll } from '@vueuse/core'
import gsap from 'gsap'
import { api } from '../utils/http'
import { getMediaUrl } from '../utils/media'
import { renderMarkdown } from '../utils/markdown'
import TracingBeam from '../components/ui/TracingBeam.vue'

// 新后端文章类型
interface Article {
  id: number
  title: string
  slug: string
  summary: string | null
  content: string | null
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

const route = useRoute()
const router = useRouter()

// ========== 数据 ==========
const article = ref<Article | null>(null)
const loading = ref(true)
const contentRef = ref<HTMLElement>()

// ========== 滚动与进度 ==========
const { y: scrollY } = useWindowScroll()
const readingProgress = ref(0)
const activeHeadingId = ref('')

// ========== 目录 ==========
interface TocItem {
  id: string
  text: string
  level: number
}
const tocItems = ref<TocItem[]>([])

// ========== 计算属性 ==========
const contentHtml = computed(() => {
  if (!article.value?.content) return ''
  // 新后端存储的是 Markdown 格式
  return renderMarkdown(article.value.content)
})

const coverUrl = computed(() => {
  if (!article.value?.cover) return ''
  return getMediaUrl(article.value.cover.url)
})

// ========== 工具函数 ==========
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '未发布'
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function estimateReadTime(content: any): number {
  let text = ''
  if (typeof content === 'string') text = content
  else if (Array.isArray(content)) text = JSON.stringify(content)
  return Math.max(1, Math.ceil(text.length / 300))
}

function goBack() {
  router.push('/blog')
}

// ========== 生成目录 ==========
function generateToc() {
  if (!contentRef.value) return
  const headings = contentRef.value.querySelectorAll('h2, h3')
  const items: TocItem[] = []
  headings.forEach((heading, index) => {
    const id = `heading-${index}`
    heading.id = id
    items.push({
      id,
      text: heading.textContent || '',
      level: heading.tagName === 'H2' ? 2 : 3,
    })
  })
  tocItems.value = items
}



// ========== 滚动监听 ==========
function updateReadingProgress() {
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  readingProgress.value = docHeight > 0 ? (scrollY.value / docHeight) * 100 : 0
}

function setupScrollObserver() {
  if (!contentRef.value) return
  const headings = contentRef.value.querySelectorAll('h2, h3')
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          activeHeadingId.value = entry.target.id
        }
      })
    },
    { rootMargin: '-100px 0px -70% 0px' }
  )
  headings.forEach((heading) => observer.observe(heading))
  return () => observer.disconnect()
}

// ========== 入场动画 ==========
function playEntryAnimation() {
  gsap.from('.hero-title', { opacity: 0, y: 40, duration: 0.8, ease: 'power3.out' })
  gsap.from('.hero-meta', { opacity: 0, y: 30, duration: 0.8, delay: 0.2, ease: 'power3.out' })
}

function scrollToHeading(id: string) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function shareArticle() {
  if (navigator.share) {
    navigator.share({ title: article.value?.title, url: window.location.href })
  } else {
    navigator.clipboard.writeText(window.location.href)
  }
}

// ========== 生命周期 ==========
let cleanupObserver: (() => void) | undefined

onMounted(async () => {
  try {
    const slug = route.params.id as string
    // 使用新后端 API，通过 slug 获取文章
    const res = await api.get<Article>(`/articles/${slug}`)
    article.value = res.data
    await nextTick()
    generateToc()
    cleanupObserver = setupScrollObserver()
    playEntryAnimation()
  } catch (error) {
    console.error('Failed to fetch article:', error)
  } finally {
    loading.value = false
  }
  window.addEventListener('scroll', updateReadingProgress)
})

onUnmounted(() => {
  window.removeEventListener('scroll', updateReadingProgress)
  cleanupObserver?.()
})
</script>

<template>
  <div class="blog-detail">
    <!-- 阅读进度条 -->
    <div class="reading-progress" :style="{ width: `${readingProgress}%` }"></div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <div class="loader"></div>
    </div>

    <!-- 文章不存在 -->
    <div v-else-if="!article" class="empty-state">
      <span class="empty-icon">📄</span>
      <p>文章不存在或已被删除</p>
      <button @click="goBack" class="back-btn">返回文章列表</button>
    </div>

    <!-- 文章内容 -->
    <template v-else>
      <!-- 沉浸式 Hero -->
      <div class="hero-section">
        <div class="hero-bg">
          <img v-if="coverUrl" :src="coverUrl" :alt="article.title" />
          <div class="hero-overlay"></div>
        </div>
        <div class="hero-content">
          <button @click="goBack" class="back-link">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
            返回列表
          </button>
          <h1 class="hero-title">{{ article.title }}</h1>
          <div class="hero-meta">
            <span class="meta-item">📅 {{ formatDate(article.publishedAt) }}</span>
            <span class="meta-item">⏱️ {{ estimateReadTime(article.content) }} 分钟阅读</span>
          </div>
        </div>
      </div>

      <!-- 右侧悬浮目录 -->
      <aside v-if="tocItems.length > 0" class="floating-toc">
        <h3 class="toc-title">目录</h3>
        <nav class="toc-nav">
          <a
            v-for="item in tocItems"
            :key="item.id"
            class="toc-item"
            :class="{ active: activeHeadingId === item.id, 'is-h3': item.level === 3 }"
            @click.prevent="scrollToHeading(item.id)"
          >
            {{ item.text }}
          </a>
        </nav>
      </aside>

      <!-- 文章主体 - 使用 TracingBeam 包裹 -->
      <main class="article-main">
        <TracingBeam class="tracing-beam-wrapper">
          <article ref="contentRef" class="article-content" v-html="contentHtml"></article>
          <div class="article-footer">
            <p>感谢阅读 </p>
            <button @click="goBack" class="footer-back">← 返回文章列表</button>
          </div>
        </TracingBeam>
      </main>
    </template>
  </div>
</template>

<style scoped>
.blog-detail {
  min-height: 100vh;
  width: 100%;
}

/* ========== 阅读进度条 ========== */
.reading-progress {
  position: fixed;
  top: 0;
  left: 0;
  height: 3px;
  background: linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899);
  z-index: 200;
}

/* ========== 状态 ========== */
.loading-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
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

@keyframes spin { to { transform: rotate(360deg); } }

.empty-icon { font-size: 4rem; }

.back-btn {
  padding: 10px 24px;
  background: rgba(59, 130, 246, 0.2);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 9999px;
  color: #3b82f6;
  cursor: pointer;
}

/* ========== Hero ========== */
.hero-section {
  position: relative;
  min-height: 28vh;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: calc(-50vw + 50%);
  margin-right: calc(-50vw + 50%);
  width: 100vw;
  padding: 60px 24px 40px;
  overflow: hidden;
}

.hero-bg {
  position: absolute;
  inset: 0;
}

.hero-bg img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(60px) saturate(150%);
  transform: scale(1.2);
}

.hero-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(15, 23, 42, 0.6) 0%, rgba(15, 23, 42, 0.95) 100%);
}

.hero-content {
  position: relative;
  z-index: 1;
  max-width: 800px;
  width: 100%;
  text-align: center;
  padding: 0 24px;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  margin-bottom: 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 9999px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.back-link:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.hero-title {
  font-size: 1.75rem;
  font-weight: 700;
  color: white;
  line-height: 1.3;
  margin-bottom: 12px;
}

@media (min-width: 640px) {
  .hero-title { font-size: 2rem; }
}

@media (min-width: 768px) {
  .hero-title { font-size: 2.25rem; }
}

.hero-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px 20px;
  color: rgba(148, 163, 184, 0.8);
  font-size: 0.85rem;
}

/* ========== 右侧悬浮目录 ========== */
.floating-toc {
  display: none;
}

@media (min-width: 1400px) {
  .floating-toc {
    display: block;
    position: fixed;
    right: calc(50% - 680px);
    top: 50%;
    transform: translateY(-50%);
    width: 180px;
    max-height: 60vh;
    overflow-y: auto;
    padding: 16px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    z-index: 50;
  }
}

@media (min-width: 1600px) {
  .floating-toc {
    right: calc(50% - 720px);
  }
}

.toc-title {
  font-size: 0.75rem;
  font-weight: 600;
  color: rgba(148, 163, 184, 0.5);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 12px;
}

.toc-nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.toc-item {
  padding: 6px 12px;
  font-size: 0.8rem;
  color: rgba(148, 163, 184, 0.7);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  border-left: 2px solid transparent;
}

.toc-item:hover {
  background: rgba(255, 255, 255, 0.05);
  color: white;
}

.toc-item.active {
  background: rgba(59, 130, 246, 0.1);
  border-left-color: #3b82f6;
  color: white;
}

.toc-item.is-h3 {
  padding-left: 24px;
  font-size: 0.75rem;
}

/* ========== 文章主体 ========== */
.article-main {
  position: relative;
  max-width: 900px;
  margin: 0 auto;
  padding: 40px 24px 120px;
}

@media (min-width: 768px) {
  .article-main {
    padding: 48px 40px 140px;
  }
}

@media (min-width: 1024px) {
  .article-main {
    max-width: 960px;
    padding: 56px 48px 140px;
  }
}

/* TracingBeam 包裹器 */
.tracing-beam-wrapper {
  position: relative;
}

/* ========== 文章内容排版 ========== */
.article-content {
  color: rgba(226, 232, 240, 0.9);
  font-size: 1.1rem;
  line-height: 1.9;
}

.article-content :deep(h2) {
  font-size: 1.75rem;
  font-weight: 600;
  color: white;
  margin: 3rem 0 1.5rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  scroll-margin-top: 100px;
}

.article-content :deep(h3) {
  font-size: 1.35rem;
  font-weight: 600;
  color: white;
  margin: 2rem 0 1rem;
  scroll-margin-top: 100px;
}

.article-content :deep(p) {
  margin: 1.5rem 0;
}

.article-content :deep(a) {
  color: #60a5fa;
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* 引用块 */
.article-content :deep(blockquote) {
  margin: 2rem 0;
  padding: 1.25rem 1.5rem;
  background: rgba(59, 130, 246, 0.08);
  border-left: 4px solid #3b82f6;
  border-radius: 0 12px 12px 0;
  color: rgba(148, 163, 184, 0.9);
  font-style: italic;
}

/* 代码块容器 */
.article-content :deep(.code-block) {
  margin: 1.5rem 0;
  border-radius: 8px;
  overflow: hidden;
  background: #282c34;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.article-content :deep(.code-header) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: #21252b;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.article-content :deep(.code-lang) {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  text-transform: uppercase;
  font-weight: 500;
}



.article-content :deep(.code-block pre) {
  margin: 0;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 0;
}

.article-content :deep(.code-block pre)::before {
  display: none;
}

.article-content :deep(.code-block pre code) {
  display: block;
  padding: 16px;
  font-family: 'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, monospace;
  font-size: 14px;
  line-height: 1.6;
  overflow-x: auto;
  background: transparent;
  color: #abb2bf;
}

/* 旧的 pre 样式作为后备 */
.article-content :deep(pre:not(.hljs)) {
  margin: 1.5rem 0;
  padding: 16px;
  background: #282c34;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  overflow-x: auto;
}

.article-content :deep(pre.hljs) {
  margin: 0;
  background: transparent;
}

.article-content :deep(pre code) {
  font-family: 'JetBrains Mono', 'Fira Code', 'SF Mono', Consolas, monospace;
  font-size: 14px;
  line-height: 1.6;
}

/* 行内代码 */
.article-content :deep(code) {
  padding: 2px 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  font-family: 'SF Mono', monospace;
  font-size: 0.9em;
  color: #f472b6;
}

.article-content :deep(pre code) {
  padding: 0;
  background: transparent;
  color: #e2e8f0;
}

/* 图片 */
.article-content :deep(img) {
  max-width: 100%;
  border-radius: 12px;
  margin: 2rem 0;
}

/* 列表 */
.article-content :deep(ul), .article-content :deep(ol) {
  margin: 1.5rem 0;
  padding-left: 1.5rem;
}

.article-content :deep(li) {
  margin: 0.75rem 0;
}

/* ========== 文章底部 ========== */
.article-footer {
  margin-top: 80px;
  padding-top: 40px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  text-align: center;
  color: rgba(148, 163, 184, 0.6);
}

.footer-back {
  margin-top: 20px;
  padding: 12px 28px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 9999px;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  transition: all 0.3s ease;
}

.footer-back:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}
</style>
