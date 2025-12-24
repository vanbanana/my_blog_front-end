<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, RouterLink, useRoute } from 'vue-router'
import gsap from 'gsap'
import FloatingHeader from './components/FloatingHeader.vue'
import GlobalAI from './components/GlobalAI.vue'

const route = useRoute()

// 判断是否为全屏页面（仅隐藏 Header，保留 Dock）
const isFullscreenPage = computed(() => {
  return route.path === '/bookmarks'
})

// GSAP 页面过渡动画
function onEnter(el: Element, done: () => void) {
  gsap.fromTo(
    el,
    { opacity: 0, y: 20 },
    {
      opacity: 1,
      y: 0,
      duration: 0.5,
      ease: 'power3.out',
      onComplete: done,
    }
  )
}

function onLeave(el: Element, done: () => void) {
  gsap.to(el, {
    opacity: 0,
    y: -10,
    duration: 0.25,
    ease: 'power2.in',
    onComplete: done,
  })
}

// Dock 导航项 - 使用 SVG 图标
const dockItems = [
  { path: '/', label: '首页', iconType: 'home' },
  { path: '/blog', label: '文章', iconType: 'blog' },
  { path: '/projects', label: '作品集', iconType: 'projects' },
  { path: '/bookmarks', label: '导航', iconType: 'bookmarks' },
  { path: '/learn', label: '学习', iconType: 'learn' },
]
</script>

<template>
  <div class="app-container" :class="{ 'fullscreen-mode': isFullscreenPage }">
    <!-- 悬浮状态栏（全屏页面隐藏） -->
    <FloatingHeader v-if="!isFullscreenPage" />

    <!-- 主内容区 -->
    <main class="main-content" :class="{ 'fullscreen-content': isFullscreenPage }">
      <RouterView v-slot="{ Component }">
        <Transition
          :css="false"
          @enter="onEnter"
          @leave="onLeave"
          mode="out-in"
        >
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <!-- 全局 AI 助手 -->
    <GlobalAI />

    <!-- 底部 Dock 导航（始终显示） -->
    <div class="dock-wrapper">
      <div class="dock-container">
        <RouterLink
          v-for="item in dockItems"
          :key="item.path"
          :to="item.path"
          class="dock-item"
          :class="{ active: $route.path === item.path }"
        >
          <span class="dock-icon">
            <!-- 首页图标 -->
            <svg v-if="item.iconType === 'home'" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
            <!-- 文章图标 -->
            <svg v-else-if="item.iconType === 'blog'" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
              <polyline points="10 9 9 9 8 9"/>
            </svg>
            <!-- 作品集图标 -->
            <svg v-else-if="item.iconType === 'projects'" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="7" height="7" rx="1"/>
              <rect x="14" y="3" width="7" height="7" rx="1"/>
              <rect x="14" y="14" width="7" height="7" rx="1"/>
              <rect x="3" y="14" width="7" height="7" rx="1"/>
            </svg>
            <!-- 导航图标 -->
            <svg v-else-if="item.iconType === 'bookmarks'" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="12" cy="12" r="10"/>
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>
            </svg>
            <!-- 学习图标 -->
            <svg v-else-if="item.iconType === 'learn'" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
          </span>
          <span class="dock-label">{{ item.label }}</span>
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-container {
  min-height: 100vh;
  position: relative;
}

/* 全屏模式 */
.app-container.fullscreen-mode {
  overflow: hidden;
}

/* ========== 主内容区 ========== */
.main-content {
  max-width: 1400px;
  width: 100%;
  margin: 0 auto;
  padding: 80px 24px 120px; /* 顶部留空给 Header，底部留空给 Dock */
}

/* 全屏内容区（无 padding） */
.main-content.fullscreen-content {
  max-width: none;
  padding: 0;
  margin: 0;
}

@media (min-width: 768px) {
  .main-content {
    padding: 100px 32px 140px;
  }
  
  .main-content.fullscreen-content {
    padding: 0;
  }
}



/* ========== 底部 Dock - macOS 风格 ========== */
.dock-wrapper {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
}

.dock-container {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  padding: 8px 12px;
  background: rgba(24, 24, 27, 0.85);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid rgba(63, 63, 70, 0.5);
  border-radius: 18px;
  box-shadow:
    0 0 0 0.5px rgba(255, 255, 255, 0.1) inset,
    0 20px 40px rgba(0, 0, 0, 0.5),
    0 8px 16px rgba(0, 0, 0, 0.3);
}

.dock-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  border-radius: 12px;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  text-decoration: none;
  transform-origin: bottom center;
}

.dock-item:hover {
  transform: translateY(-8px) scale(1.15);
}

/* 相邻项也有轻微放大 */
.dock-item:hover + .dock-item,
.dock-item:has(+ .dock-item:hover) {
  transform: translateY(-4px) scale(1.08);
}

.dock-item.active {
  background: rgba(59, 130, 246, 0.12);
}

.dock-item.active::after {
  content: '';
  position: absolute;
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 4px;
  height: 4px;
  background: #3b82f6;
  border-radius: 50%;
}

.dock-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  background: linear-gradient(145deg, rgba(63, 63, 70, 0.6), rgba(39, 39, 42, 0.8));
  border: 1px solid rgba(82, 82, 91, 0.5);
  border-radius: 12px;
  color: rgba(212, 212, 216, 0.9);
  transition: all 0.25s ease;
  box-shadow: 
    0 2px 8px rgba(0, 0, 0, 0.3),
    0 0 0 0.5px rgba(255, 255, 255, 0.05) inset;
}

.dock-item:hover .dock-icon {
  color: white;
  background: linear-gradient(145deg, rgba(82, 82, 91, 0.7), rgba(63, 63, 70, 0.9));
  box-shadow: 
    0 4px 16px rgba(0, 0, 0, 0.4),
    0 0 0 0.5px rgba(255, 255, 255, 0.1) inset;
}

.dock-item.active .dock-icon {
  background: linear-gradient(145deg, rgba(59, 130, 246, 0.3), rgba(37, 99, 235, 0.4));
  border-color: rgba(59, 130, 246, 0.4);
  color: white;
}

.dock-label {
  position: absolute;
  top: -32px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 10px;
  background: rgba(24, 24, 27, 0.95);
  border: 1px solid rgba(63, 63, 70, 0.5);
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 500;
  color: rgba(228, 228, 231, 0.9);
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: all 0.2s ease;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.dock-item:hover .dock-label {
  opacity: 1;
  transform: translateX(-50%) translateY(-4px);
}

/* 移动端优化 */
@media (max-width: 640px) {
  .dock-wrapper {
    bottom: 12px;
  }
  
  .dock-container {
    padding: 6px 10px;
    gap: 2px;
  }
  
  .dock-icon {
    width: 40px;
    height: 40px;
  }
  
  .dock-item {
    padding: 6px 8px;
  }
  
  .dock-item:hover {
    transform: translateY(-6px) scale(1.1);
  }
}
</style>
