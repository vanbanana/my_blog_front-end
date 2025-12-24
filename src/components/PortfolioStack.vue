<script setup lang="ts">
/**
 * 游戏卡牌堆叠效果 - Portfolio Stack
 * 卡片正着堆叠，鼠标移过时水平展开
 */
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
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
}

const props = defineProps<{
  projects: Project[]
}>()

const router = useRouter()

// 当前激活的卡片索引
const activeIndex = ref(0)
const targetIndex = ref(0) // 目标索引，用于平滑过渡
const isHovering = ref(false)
const containerRef = ref<HTMLElement | null>(null)

// 使用 requestAnimationFrame 实现平滑过渡
let animationFrame: number | null = null
function smoothUpdateIndex() {
  if (activeIndex.value !== targetIndex.value) {
    const diff = targetIndex.value - activeIndex.value
    const step = diff > 0 ? Math.ceil(diff * 0.3) : Math.floor(diff * 0.3)
    activeIndex.value += step || (diff > 0 ? 1 : -1)
  }
  if (isHovering.value) {
    animationFrame = requestAnimationFrame(smoothUpdateIndex)
  }
}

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

// 计算每张卡片的堆叠样式
function getStackStyle(index: number) {
  const total = props.projects.length
  const offset = index - activeIndex.value
  
  // 基础堆叠参数 - 正着堆叠（无倾斜）
  const stackOffset = 18 // 堆叠时的偏移量（增大让用户看到后面的卡片）
  
  let translateX = 0
  let translateY = 0
  let translateZ = 0
  let opacity = 1
  let scale = 1
  
  if (isHovering.value) {
    // 展开状态 - 水平展开
    translateX = offset * 200
    translateY = Math.abs(offset) * 10
    translateZ = -Math.abs(offset) * 30
    scale = offset === 0 ? 1.05 : 1 - Math.abs(offset) * 0.03
    opacity = 1 - Math.abs(offset) * 0.12
  } else {
    // 堆叠状态 - 正着堆叠，X/Y偏移更明显
    translateX = index * stackOffset
    translateY = index * -stackOffset * 0.8
    translateZ = -index * 12
    scale = 1 - index * 0.012
    opacity = index < 6 ? 1 - index * 0.06 : 0
  }
  
  return {
    transform: `
      perspective(1200px)
      translateX(${translateX}px)
      translateY(${translateY}px)
      translateZ(${translateZ}px)
      scale(${scale})
    `,
    opacity,
    zIndex: total - Math.abs(offset),
    // 更快的过渡动画
    transition: isHovering.value 
      ? 'all 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94)' 
      : 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
  }
}

// 鼠标在容器内移动时更新激活卡片
function handleContainerMouseMove(e: MouseEvent) {
  if (!containerRef.value) return
  
  const rect = containerRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const width = rect.width
  
  // 使用更宽松的边界计算，让整个容器区域都能响应
  const padding = 50 // 左右边距
  const effectiveWidth = width - padding * 2
  const effectiveX = Math.max(0, Math.min(x - padding, effectiveWidth))
  const progress = effectiveX / effectiveWidth
  
  // 根据鼠标位置计算激活的卡片索引
  const newIndex = Math.round(progress * (props.projects.length - 1))
  targetIndex.value = Math.max(0, Math.min(newIndex, props.projects.length - 1))
  
  // 直接更新，不使用平滑过渡（更即时的响应）
  activeIndex.value = targetIndex.value
}

function handleContainerEnter() {
  isHovering.value = true
  // 启动平滑动画循环
  if (animationFrame) cancelAnimationFrame(animationFrame)
  animationFrame = requestAnimationFrame(smoothUpdateIndex)
}

function handleContainerLeave() {
  isHovering.value = false
  activeIndex.value = 0
  targetIndex.value = 0
  if (animationFrame) {
    cancelAnimationFrame(animationFrame)
    animationFrame = null
  }
}

// 单张卡片的 3D 视差效果（同时触发容器滚动）
function handleCardMouseMove(e: MouseEvent, project: Project) {
  // 先处理容器滚动逻辑
  handleContainerMouseMove(e)
  
  // 再处理卡片 3D 视差效果
  const card = e.currentTarget as HTMLElement
  const rect = card.getBoundingClientRect()
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2
  
  const mouseX = e.clientX - centerX
  const mouseY = e.clientY - centerY
  
  const state = getCardState(project.id)
  state.rotateX = (mouseY / (rect.height / 2)) * -8
  state.rotateY = (mouseX / (rect.width / 2)) * 8
  state.isHovered = true
}

function handleCardMouseLeave(project: Project) {
  const state = getCardState(project.id)
  state.isHovered = false
  state.rotateX = 0
  state.rotateY = 0
}

function getCardInnerStyle(project: Project) {
  const state = getCardState(project.id)
  if (!state.isHovered) return {}
  
  return {
    transform: `rotateX(${state.rotateX}deg) rotateY(${state.rotateY}deg)`,
  }
}

function getShineStyle(project: Project) {
  const state = getCardState(project.id)
  return {
    background: `radial-gradient(circle at ${50 + state.rotateY * 4}% ${50 - state.rotateX * 4}%, rgba(255,255,255,0.2) 0%, transparent 60%)`,
    opacity: state.isHovered ? 1 : 0,
  }
}

function navigateToProject(project: Project) {
  router.push(`/projects/${project.id}`)
}
</script>

<template>
  <div class="portfolio-stack">
    <div 
      ref="containerRef"
      class="stack-container"
      @mouseenter="handleContainerEnter"
      @mouseleave="handleContainerLeave"
      @mousemove="handleContainerMouseMove"
    >
      <div
        v-for="(project, index) in projects"
        :key="project.id"
        class="card-wrapper"
        :style="getStackStyle(index)"
        @click="navigateToProject(project)"
      >
        <div 
          class="project-card"
          :style="getCardInnerStyle(project)"
          @mousemove="handleCardMouseMove($event, project)"
          @mouseleave="handleCardMouseLeave(project)"
        >
          <!-- 光泽效果层 -->
          <div class="shine-layer" :style="getShineStyle(project)" />
          
          <!-- 封面图 -->
          <div class="card-image">
            <img
              v-if="project.cover"
              :src="getMediaUrl(project.cover?.url)"
              :alt="project.title"
            />
            <div v-else class="placeholder">
              <span>{{ project.title.charAt(0) }}</span>
            </div>
            <div class="image-overlay" />
          </div>
          
          <!-- 内容区 -->
          <div class="card-content">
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
            </div>
          </div>
          
          <!-- 边框光效 -->
          <div class="border-glow" :class="{ visible: index === activeIndex && isHovering }" />
          
          <!-- 卡片编号 -->
          <div class="card-number">{{ String(index + 1).padStart(2, '0') }}</div>
        </div>
      </div>
    </div>
    
    <!-- 指示器 -->
    <div class="stack-indicators">
      <button
        v-for="(project, index) in projects"
        :key="project.id"
        class="indicator"
        :class="{ active: index === activeIndex }"
        @click="activeIndex = index; isHovering = true"
      />
    </div>
    
    <p class="hint">{{ isHovering ? '移动鼠标浏览卡片' : '悬停查看堆叠卡片' }}</p>
  </div>
</template>

<style scoped>
.portfolio-stack {
  padding: 60px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stack-container {
  position: relative;
  width: 100%;
  max-width: 1100px;
  height: 520px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  /* 扩大交互区域 */
  padding: 0 100px;
}

.card-wrapper {
  position: absolute;
  width: 340px;
  height: 460px;
  transform-style: preserve-3d;
  will-change: transform, opacity;
}

.project-card {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 20px;
  overflow: hidden;
  background: rgba(24, 24, 27, 0.95);
  border: 1px solid rgba(63, 63, 70, 0.6);
  transform-style: preserve-3d;
  transition: transform 0.2s ease-out;
  box-shadow: 
    0 25px 50px rgba(0, 0, 0, 0.5),
    0 10px 20px rgba(0, 0, 0, 0.3);
  /* 修复 transform 时圆角消失的问题 */
  -webkit-mask-image: -webkit-radial-gradient(white, black);
  mask-image: radial-gradient(white, black);
  isolation: isolate;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

/* 光泽效果 */
.shine-layer {
  position: absolute;
  inset: 0;
  transition: opacity 0.3s ease;
  pointer-events: none;
  z-index: 10;
  border-radius: 20px;
}

/* 封面图 */
.card-image {
  position: relative;
  height: 55%;
  overflow: hidden;
  border-radius: 20px 20px 0 0;
}

.card-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

.placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #27272a 0%, #3f3f46 100%);
  font-size: 4rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.1);
}

.image-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    transparent 40%,
    rgba(24, 24, 27, 0.9) 100%
  );
}

/* 内容区 */
.card-content {
  position: relative;
  padding: 20px 24px;
}

.card-title {
  font-size: 1.35rem;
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
}

.view-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  border: none;
  border-radius: 12px;
  color: white;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.view-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(59, 130, 246, 0.4);
}

/* 边框光效 */
.border-glow {
  position: absolute;
  inset: -2px;
  border-radius: 22px;
  background: linear-gradient(
    135deg,
    rgba(59, 130, 246, 0.6) 0%,
    rgba(139, 92, 246, 0.4) 50%,
    rgba(236, 72, 153, 0.6) 100%
  );
  opacity: 0;
  transition: opacity 0.4s ease;
  z-index: -1;
  filter: blur(12px);
}

.border-glow.visible {
  opacity: 0.8;
}

/* 卡片编号 */
.card-number {
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 6px 12px;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.7);
  font-family: 'SF Mono', monospace;
  z-index: 20;
}

/* 指示器 */
.stack-indicators {
  display: flex;
  gap: 8px;
  margin-top: 32px;
}

.indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  cursor: pointer;
  transition: all 0.3s ease;
}

.indicator:hover {
  background: rgba(255, 255, 255, 0.4);
}

.indicator.active {
  background: #3b82f6;
  transform: scale(1.3);
  box-shadow: 0 0 12px rgba(59, 130, 246, 0.6);
}

.hint {
  text-align: center;
  margin-top: 20px;
  font-size: 0.875rem;
  color: #71717a;
}

/* 响应式 */
@media (max-width: 768px) {
  .stack-container {
    height: 450px;
  }
  
  .card-wrapper {
    width: 280px;
    height: 400px;
  }
}
</style>
