<script setup lang="ts">
/**
 * Inspira UI 风格 - 3D 作品集网格
 * 使用视差 3D 卡片效果
 */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { getMediaUrl } from '../utils/media'
import { cn } from '../utils/cn'

// 新后端项目类型
interface Project {
  id: number
  title: string
  description: string | null
  content?: string | null
  demoUrl: string | null
  repoUrl: string | null
  tags: string[] | null
  cover?: {
    id: number
    url: string
  } | null
}

const props = defineProps<{
  projects: Project[]
}>()

const router = useRouter()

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

// 3D 卡片状态
interface CardState {
  rotateX: number
  rotateY: number
  isHovered: boolean
}

const cardStates = ref<Map<number, CardState>>(new Map())

function getCardState(id: number): CardState {
  if (!cardStates.value.has(id)) {
    cardStates.value.set(id, { rotateX: 0, rotateY: 0, isHovered: false })
  }
  return cardStates.value.get(id)!
}

function handleMouseMove(e: MouseEvent, project: Project) {
  const card = e.currentTarget as HTMLElement
  const rect = card.getBoundingClientRect()
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2
  
  const mouseX = e.clientX - centerX
  const mouseY = e.clientY - centerY
  
  const state = getCardState(project.id)
  state.rotateX = (mouseY / (rect.height / 2)) * -12
  state.rotateY = (mouseX / (rect.width / 2)) * 12
}

function handleMouseEnter(project: Project) {
  const state = getCardState(project.id)
  state.isHovered = true
}

function handleMouseLeave(project: Project) {
  const state = getCardState(project.id)
  state.isHovered = false
  state.rotateX = 0
  state.rotateY = 0
}

function getCardStyle(project: Project) {
  const state = getCardState(project.id)
  return {
    transform: state.isHovered 
      ? `perspective(1000px) rotateX(${state.rotateX}deg) rotateY(${state.rotateY}deg) scale3d(1.02, 1.02, 1.02)`
      : 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
    transition: state.isHovered 
      ? 'transform 0.1s ease-out' 
      : 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
  }
}

function getShineStyle(project: Project) {
  const state = getCardState(project.id)
  return {
    background: `radial-gradient(circle at ${50 + state.rotateY * 3}% ${50 - state.rotateX * 3}%, rgba(255,255,255,0.15) 0%, transparent 60%)`
  }
}

function navigateToProject(project: Project) {
  router.push(`/projects/${project.id}`)
}
</script>

<template>
  <div class="portfolio-grid">
    <div class="grid-container">
      <div
        v-for="project in projects"
        :key="project.id"
        class="card-wrapper"
        @mousemove="handleMouseMove($event, project)"
        @mouseenter="handleMouseEnter(project)"
        @mouseleave="handleMouseLeave(project)"
        @click="navigateToProject(project)"
      >
        <div 
          class="project-card"
          :style="getCardStyle(project)"
        >
          <!-- 光泽效果层 -->
          <div 
            class="shine-layer"
            :class="{ visible: getCardState(project.id).isHovered }"
            :style="getShineStyle(project)"
          />
          
          <!-- 封面图 -->
          <div class="card-image">
            <img
              v-if="project.cover"
              :src="getMediaUrl(project.cover?.url)"
              :alt="project.title"
              :class="{ zoomed: getCardState(project.id).isHovered }"
            />
            <div v-else class="placeholder">
              <span>{{ project.title.charAt(0) }}</span>
            </div>
            
            <!-- 渐变遮罩 -->
            <div class="image-overlay" />
          </div>
          
          <!-- 内容区 - Z轴浮起效果 -->
          <div 
            class="card-content"
            :style="{
              transform: getCardState(project.id).isHovered 
                ? 'translateZ(40px)' 
                : 'translateZ(0)',
              transition: 'transform 0.3s ease-out'
            }"
          >
            <h3 class="card-title">{{ project.title }}</h3>
            <p class="card-desc">{{ project.description }}</p>
            
            <div class="card-tags">
              <span 
                v-for="tag in getTags(project.tags).slice(0, 3)" 
                :key="tag" 
                class="tag"
              >
                {{ tag }}
              </span>
            </div>
            
            <div class="card-footer">
              <button class="view-btn">
                <span>查看详情</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
              </button>
              
              <a 
                v-if="project.repoUrl" 
                :href="project.repoUrl" 
                target="_blank" 
                class="repo-link"
                @click.stop
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                </svg>
              </a>
            </div>
          </div>
          
          <!-- 边框光效 -->
          <div 
            class="border-glow"
            :class="{ visible: getCardState(project.id).isHovered }"
          />
        </div>
      </div>
    </div>
    
    <p class="hint">悬停卡片体验 3D 视差效果</p>
  </div>
</template>

<style scoped>
.portfolio-grid {
  padding: 40px 0;
}

.grid-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

.card-wrapper {
  perspective: 1000px;
  cursor: pointer;
}

.project-card {
  position: relative;
  height: 420px;
  border-radius: 20px;
  overflow: hidden;
  background: rgba(24, 24, 27, 0.8);
  border: 1px solid rgba(63, 63, 70, 0.5);
  transform-style: preserve-3d;
  will-change: transform;
}

/* 光泽效果 */
.shine-layer {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
  z-index: 10;
  border-radius: 20px;
}

.shine-layer.visible {
  opacity: 1;
}

/* 封面图 */
.card-image {
  position: relative;
  height: 55%;
  overflow: hidden;
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

.card-image img.zoomed {
  transform: scale(1.1);
}

.placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #27272a 0%, #3f3f46 100%);
  font-size: 3rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.1);
}

.image-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    transparent 50%,
    rgba(24, 24, 27, 0.8) 100%
  );
}

/* 内容区 */
.card-content {
  position: relative;
  padding: 20px 24px;
  transform-style: preserve-3d;
}

.card-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #fafafa;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-desc {
  font-size: 0.875rem;
  color: #a1a1aa;
  line-height: 1.6;
  margin-bottom: 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
}

.tag {
  padding: 4px 10px;
  background: rgba(59, 130, 246, 0.15);
  color: #93c5fd;
  font-size: 0.75rem;
  border-radius: 9999px;
  border: 1px solid rgba(59, 130, 246, 0.25);
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.view-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  border: none;
  border-radius: 10px;
  color: white;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.view-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.4);
}

.repo-link {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: rgba(63, 63, 70, 0.5);
  border: 1px solid rgba(82, 82, 91, 0.5);
  border-radius: 10px;
  color: #a1a1aa;
  transition: all 0.3s ease;
}

.repo-link:hover {
  background: rgba(82, 82, 91, 0.7);
  color: white;
}

/* 边框光效 */
.border-glow {
  position: absolute;
  inset: -1px;
  border-radius: 21px;
  background: linear-gradient(
    135deg,
    rgba(59, 130, 246, 0.5) 0%,
    transparent 50%,
    rgba(139, 92, 246, 0.5) 100%
  );
  opacity: 0;
  transition: opacity 0.4s ease;
  z-index: -1;
  filter: blur(8px);
}

.border-glow.visible {
  opacity: 0.6;
}

.hint {
  text-align: center;
  margin-top: 32px;
  font-size: 0.875rem;
  color: #71717a;
}

/* 响应式 */
@media (max-width: 768px) {
  .grid-container {
    grid-template-columns: 1fr;
    padding: 0 16px;
  }
  
  .project-card {
    height: 380px;
  }
}
</style>
