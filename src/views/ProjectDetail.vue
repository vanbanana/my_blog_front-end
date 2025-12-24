<script setup lang="ts">
/**
 * 项目详情页
 * macOS 风格，注重图片展示
 */
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import gsap from 'gsap'
import { api } from '../utils/http'
import { getMediaUrl } from '../utils/media'

// 新后端项目类型
interface Project {
  id: number
  title: string
  description: string | null
  content: string | null
  demoUrl: string | null
  repoUrl: string | null
  tags: string[] | null
  cover?: {
    id: number
    url: string
  } | null
  images?: Array<{
    media: {
      id: number
      url: string
    }
  }>
}

const route = useRoute()
const router = useRouter()

const project = ref<Project | null>(null)
const loading = ref(true)
const activeImageIndex = ref(0)
const showLightbox = ref(false)

// 获取项目数据
onMounted(async () => {
  try {
    const id = route.params.id as string
    // 使用新后端 API
    const res = await api.get<Project>(`/projects/${id}`)
    project.value = res.data
    
    // 入场动画
    gsap.fromTo('.project-hero', 
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }
    )
    gsap.fromTo('.project-content', 
      { opacity: 0, y: 40 },
      { opacity: 1, y: 0, duration: 0.6, delay: 0.2, ease: 'power3.out' }
    )
  } catch (error) {
    console.error('Failed to fetch project:', error)
  } finally {
    loading.value = false
  }
})

// 解析 tags
function getTags(tags: string[] | string | null): string[] {
  if (!tags) return []
  if (Array.isArray(tags)) return tags
  try {
    return JSON.parse(tags)
  } catch {
    return tags.split(',').map((t) => t.trim()).filter(Boolean)
  }
}

// 获取所有图片（封面 + 图片集）
const allImages = computed(() => {
  if (!project.value) return []
  const images: string[] = []
  if (project.value.cover) {
    images.push(getMediaUrl(project.value.cover?.url))
  }
  if (project.value.images && Array.isArray(project.value.images)) {
    project.value.images.forEach(img => {
      if (img?.media) images.push(getMediaUrl(img.media?.url))
    })
  }
  return images
})

// 打开灯箱
function openLightbox(index: number) {
  activeImageIndex.value = index
  showLightbox.value = true
}

// 关闭灯箱
function closeLightbox() {
  showLightbox.value = false
}

// 切换图片
function nextImage() {
  activeImageIndex.value = (activeImageIndex.value + 1) % allImages.value.length
}

function prevImage() {
  activeImageIndex.value = (activeImageIndex.value - 1 + allImages.value.length) % allImages.value.length
}

// 返回
function goBack() {
  router.back()
}
</script>

<template>
  <div class="project-detail">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
    </div>

    <template v-else-if="project">
      <!-- 返回按钮 -->
      <button class="back-btn" @click="goBack">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
        返回
      </button>

      <!-- Hero 区域 -->
      <div class="project-hero">
        <div class="hero-image" @click="openLightbox(0)">
          <img 
            v-if="project.cover" 
            :src="getMediaUrl(project.cover?.url)" 
            :alt="project.title"
          />
          <div class="hero-overlay">
            <span class="view-hint">点击查看大图</span>
          </div>
        </div>
      </div>

      <!-- 项目信息 -->
      <div class="project-content">
        <div class="project-header">
          <h1 class="project-title">{{ project.title }}</h1>
          <div class="project-tags">
            <span v-for="tag in getTags(project.tags)" :key="tag" class="tag">
              {{ tag }}
            </span>
          </div>
        </div>

        <p class="project-desc">{{ project.description }}</p>

        <!-- 操作按钮 -->
        <div class="project-actions">
          <a v-if="project.demoUrl" :href="project.demoUrl" target="_blank" class="action-btn primary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
              <polyline points="15 3 21 3 21 9"/>
              <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
            在线演示
          </a>
          <a v-if="project.repoUrl" :href="project.repoUrl" target="_blank" class="action-btn secondary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
            查看源码
          </a>
        </div>

        <!-- 图片画廊 -->
        <div v-if="allImages.length > 1" class="image-gallery">
          <h2 class="gallery-title">项目截图</h2>
          <div class="gallery-grid">
            <div 
              v-for="(img, index) in allImages" 
              :key="index" 
              class="gallery-item"
              @click="openLightbox(index)"
            >
              <img :src="img" :alt="`${project.title} - ${index + 1}`" />
              <div class="gallery-overlay">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="M21 21l-4.35-4.35"/>
                  <path d="M11 8v6M8 11h6"/>
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- 详细介绍 -->
        <div v-if="project.content" class="project-body">
          <h2 class="section-title">项目介绍</h2>
          <div class="content-text">{{ project.content }}</div>
        </div>
      </div>

      <!-- 灯箱 -->
      <Teleport to="body">
        <Transition name="fade">
          <div v-if="showLightbox" class="lightbox" @click.self="closeLightbox">
            <button class="lightbox-close" @click="closeLightbox">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
            
            <button v-if="allImages.length > 1" class="lightbox-nav prev" @click="prevImage">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M15 18l-6-6 6-6"/>
              </svg>
            </button>
            
            <img :src="allImages[activeImageIndex]" class="lightbox-image" />
            
            <button v-if="allImages.length > 1" class="lightbox-nav next" @click="nextImage">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 18l6-6-6-6"/>
              </svg>
            </button>

            <div v-if="allImages.length > 1" class="lightbox-counter">
              {{ activeImageIndex + 1 }} / {{ allImages.length }}
            </div>
          </div>
        </Transition>
      </Teleport>
    </template>

    <!-- 404 -->
    <div v-else class="not-found">
      <p>项目不存在</p>
      <button @click="goBack">返回</button>
    </div>
  </div>
</template>


<style scoped>
.project-detail {
  max-width: 1000px;
  margin: 0 auto;
  padding: 80px 24px 120px;
}

/* 加载状态 */
.loading-state {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 400px;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255, 255, 255, 0.1);
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 返回按钮 */
.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-bottom: 24px;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  transform: translateX(-4px);
}

/* Hero 区域 */
.project-hero {
  margin-bottom: 32px;
}

.hero-image {
  position: relative;
  border-radius: 20px;
  overflow: hidden;
  cursor: pointer;
  aspect-ratio: 16 / 9;
}

.hero-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.hero-image:hover img {
  transform: scale(1.03);
}

.hero-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.hero-image:hover .hero-overlay {
  opacity: 1;
}

.view-hint {
  padding: 10px 20px;
  background: rgba(0, 0, 0, 0.6);
  border-radius: 8px;
  color: white;
  font-size: 0.9rem;
}

/* 项目内容 */
.project-content {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 32px;
}

.project-header {
  margin-bottom: 20px;
}

.project-title {
  font-size: 2rem;
  font-weight: 700;
  color: white;
  margin-bottom: 16px;
}

.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag {
  padding: 6px 14px;
  background: rgba(59, 130, 246, 0.15);
  color: #93c5fd;
  font-size: 0.85rem;
  border-radius: 9999px;
  border: 1px solid rgba(59, 130, 246, 0.25);
}

.project-desc {
  font-size: 1.1rem;
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.7;
  margin-bottom: 24px;
}

/* 操作按钮 */
.project-actions {
  display: flex;
  gap: 12px;
  margin-bottom: 40px;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 0.95rem;
  font-weight: 500;
  text-decoration: none;
  transition: all 0.3s ease;
}

.action-btn.primary {
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  color: white;
}

.action-btn.primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(59, 130, 246, 0.4);
}

.action-btn.secondary {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: white;
}

.action-btn.secondary:hover {
  background: rgba(255, 255, 255, 0.1);
}

/* 图片画廊 */
.image-gallery {
  margin-bottom: 40px;
}

.gallery-title,
.section-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: white;
  margin-bottom: 20px;
}

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}

.gallery-item {
  position: relative;
  aspect-ratio: 16 / 10;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
}

.gallery-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}

.gallery-item:hover img {
  transform: scale(1.08);
}

.gallery-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
  color: white;
}

.gallery-item:hover .gallery-overlay {
  opacity: 1;
}

/* 详细介绍 */
.project-body {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 32px;
}

.content-text {
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.75);
  line-height: 1.8;
  white-space: pre-wrap;
}

/* 灯箱 */
.lightbox {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 40px;
}

.lightbox-close {
  position: absolute;
  top: 20px;
  right: 20px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 50%;
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
}

.lightbox-close:hover {
  background: rgba(255, 255, 255, 0.2);
}

.lightbox-image {
  max-width: 90%;
  max-height: 85vh;
  object-fit: contain;
  border-radius: 8px;
}

.lightbox-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  padding: 16px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 50%;
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
}

.lightbox-nav:hover {
  background: rgba(255, 255, 255, 0.2);
}

.lightbox-nav.prev { left: 20px; }
.lightbox-nav.next { right: 20px; }

.lightbox-counter {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 16px;
  background: rgba(0, 0, 0, 0.6);
  border-radius: 20px;
  color: white;
  font-size: 0.9rem;
}

/* 404 */
.not-found {
  text-align: center;
  padding: 100px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.not-found button {
  margin-top: 20px;
  padding: 10px 24px;
  background: #3b82f6;
  border: none;
  border-radius: 8px;
  color: white;
  cursor: pointer;
}

/* 动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 响应式 */
@media (max-width: 640px) {
  .project-title {
    font-size: 1.5rem;
  }
  
  .project-actions {
    flex-direction: column;
  }
  
  .gallery-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
