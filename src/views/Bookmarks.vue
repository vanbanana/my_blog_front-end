<script setup lang="ts">
/**
 * 资源导航页 - 新版设计
 * 左侧分类 + 顶部标签 + 卡片网格
 */
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import gsap from 'gsap'
import { api } from '../utils/http'
import { getMediaUrl } from '../utils/media'

interface Bookmark {
  id: number
  name: string
  link: string
  description: string | null
  order: number
  icon?: { id: number; url: string } | null
}

interface Tag {
  id: number
  name: string
  order: number
  bookmarks: Bookmark[]
}

interface Category {
  id: number
  name: string
  icon: string | null
  order: number
  tags: Tag[]
}

const categories = ref<Category[]>([])
const loading = ref(true)
const searchQuery = ref('')
const activeCategory = ref<Category | null>(null)
const activeTag = ref<Tag | null>(null)
const itemRefs = ref<HTMLElement[]>([])

onMounted(async () => {
  try {
    const res = await api.get<Category[]>('/bookmarks')
    categories.value = res.data || []
    if (categories.value.length > 0) {
      activeCategory.value = categories.value[0] ?? null
      if (activeCategory.value && activeCategory.value.tags.length > 0) {
        activeTag.value = activeCategory.value.tags[0] ?? null
      }
    }
  } catch (error) {
    console.error('Failed to fetch bookmarks:', error)
  } finally {
    loading.value = false
    nextTick(() => animateItemsIn())
  }
})

// 当前显示的书签
const currentBookmarks = computed(() => {
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase()
    const results: Bookmark[] = []
    categories.value.forEach(cat => {
      cat.tags.forEach(tag => {
        tag.bookmarks.forEach(b => {
          if (b.name.toLowerCase().includes(query) || b.description?.toLowerCase().includes(query)) {
            results.push(b)
          }
        })
      })
    })
    return results
  }
  return activeTag.value?.bookmarks || []
})

// 切换分类
function switchCategory(cat: Category) {
  if (cat.id === activeCategory.value?.id) return
  animateItemsOut().then(() => {
    activeCategory.value = cat
    activeTag.value = cat.tags[0] || null
    nextTick(() => animateItemsIn())
  })
}

// 切换标签
function switchTag(tag: Tag) {
  if (tag.id === activeTag.value?.id) return
  animateItemsOut().then(() => {
    activeTag.value = tag
    nextTick(() => animateItemsIn())
  })
}

// 动画
function animateItemsIn() {
  if (!itemRefs.value.length) return
  gsap.fromTo(itemRefs.value,
    { opacity: 0, y: 20, scale: 0.95 },
    { opacity: 1, y: 0, scale: 1, duration: 0.4, stagger: 0.03, ease: 'power3.out' }
  )
}

function animateItemsOut(): Promise<void> {
  return new Promise(resolve => {
    if (!itemRefs.value.length) { resolve(); return }
    gsap.to(itemRefs.value, {
      opacity: 0, y: -10, scale: 0.95,
      duration: 0.2, stagger: 0.02, ease: 'power2.in',
      onComplete: resolve
    })
  })
}

function setItemRef(el: any, index: number) {
  if (el) itemRefs.value[index] = el
}

watch(currentBookmarks, () => { itemRefs.value = [] })

function onItemHover(index: number) {
  const el = itemRefs.value[index]
  if (!el) return
  gsap.to(el, { y: -4, duration: 0.3, ease: 'power2.out' })
}

function onItemLeave(index: number) {
  const el = itemRefs.value[index]
  if (!el) return
  gsap.to(el, { y: 0, duration: 0.3, ease: 'power2.out' })
}
</script>

<template>
  <div class="bookmarks-page">
    <div class="bookmarks-backdrop"></div>
    
    <aside class="category-sidebar">
      <div class="sidebar-header">
        <svg class="sidebar-logo" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/>
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>
        </svg>
        <span class="sidebar-title">导航</span>
      </div>
      <nav class="category-nav">
        <button v-for="cat in categories" :key="cat.id" class="category-item"
          :class="{ active: activeCategory?.id === cat.id }" @click="switchCategory(cat)">
          <svg class="cat-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
          </svg>
          <span class="cat-name">{{ cat.name }}</span>
        </button>
      </nav>
    </aside>

    <main class="main-content">
      <div class="search-wrapper">
        <div class="search-bar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input v-model="searchQuery" type="text" placeholder="搜索资源..." />
        </div>
      </div>

      <div v-if="activeCategory && !searchQuery" class="tags-bar">
        <button v-for="tag in activeCategory.tags" :key="tag.id" class="tag-btn"
          :class="{ active: activeTag?.id === tag.id }" @click="switchTag(tag)">
          {{ tag.name }}
        </button>
      </div>

      <div v-if="loading" class="loading-state"><div class="loader"></div></div>
      <div v-else-if="currentBookmarks.length === 0" class="empty-state">
        <svg class="empty-icon" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M20 7h-9m9 10H4m16-5H4m16-5H4m16 10h-9"/>
          <circle cx="9" cy="7" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="17" r="1"/>
        </svg>
        <p>暂无资源</p>
      </div>

      <div v-else class="bookmarks-grid">
        <a v-for="(bookmark, index) in currentBookmarks" :key="bookmark.id"
          :ref="el => setItemRef(el, index)" :href="bookmark.link" target="_blank"
          class="bookmark-card" @mouseenter="onItemHover(index)" @mouseleave="onItemLeave(index)">
          <div class="card-icon">
            <img v-if="bookmark.icon" :src="getMediaUrl(bookmark.icon.url)" :alt="bookmark.name" />
            <span v-else>{{ bookmark.name.charAt(0) }}</span>
          </div>
          <div class="card-info">
            <h3>{{ bookmark.name }}</h3>
            <p>{{ bookmark.description || '暂无描述' }}</p>
          </div>
        </a>
      </div>
    </main>
  </div>
</template>


<style scoped>
.bookmarks-page {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  padding-bottom: 80px;
  z-index: 40;
}

.bookmarks-backdrop {
  position: fixed;
  inset: 0;
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.98));
  z-index: -1;
}

/* 左侧分类 */
.category-sidebar {
  width: 300px;
  height: 150vh;
  background: rgba(10, 10, 10, 0.4);
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  padding: 20px 0;
}

.sidebar-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 20px 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  margin-bottom: 16px;
}

.sidebar-logo { font-size: 1.5rem; }
.sidebar-title { font-size: 1rem; color: white; font-weight: 600; }

.category-nav {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0 12px;
  overflow-y: auto;
}

.category-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 10px;
  border: none;
  background: transparent;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
}

.category-item:hover { background: rgba(255, 255, 255, 0.06); }
.category-item.active { background: rgba(255, 255, 255, 0.1); }
.category-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  width: 3px;
  height: 20px;
  background: #f59e0b;
  border-radius: 0 2px 2px 0;
}

.cat-icon { font-size: 1.2rem; }
.cat-name { font-size: 0.85rem; color: rgba(255, 255, 255, 0.7); }
.category-item.active .cat-name { color: white; }

/* 主内容 */
.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 24px 40px;
  overflow-y: auto;
}

/* 搜索栏 */
.search-wrapper { margin-bottom: 24px; }
.search-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 400px;
  padding: 10px 16px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
}

.search-bar svg { color: rgba(255, 255, 255, 0.4); }
.search-bar input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: white;
  font-size: 0.9rem;
}
.search-bar input::placeholder { color: rgba(255, 255, 255, 0.4); }

/* 标签栏 */
.tags-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.tag-btn {
  padding: 6px 16px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s;
}

.tag-btn:hover { background: rgba(255, 255, 255, 0.1); color: white; }
.tag-btn.active {
  background: #22c55e;
  border-color: #22c55e;
  color: white;
}

/* 状态 */
.loading-state, .empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: rgba(255, 255, 255, 0.4);
}

.empty-icon {
  opacity: 0.4;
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

/* 书签网格 */
.bookmarks-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.bookmark-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  text-decoration: none;
  transition: all 0.2s;
}

.bookmark-card:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.1);
}

.card-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(145deg, rgba(51, 65, 85, 0.8), rgba(30, 41, 59, 0.8));
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
}

.card-icon img { width: 70%; height: 70%; object-fit: contain; }
.card-icon span { font-size: 1.2rem; color: rgba(255, 255, 255, 0.4); font-weight: 600; }

.card-info { flex: 1; min-width: 0; }
.card-info h3 {
  font-size: 0.9rem;
  color: white;
  margin: 0 0 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-info p {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.5);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

/* 移动端 */
@media (max-width: 768px) {
  .category-sidebar { width: 70px; }
  .sidebar-title { display: none; }
  .cat-name { display: none; }
  .category-item { justify-content: center; padding: 12px; }
  .main-content { padding: 16px; }
}
</style>
