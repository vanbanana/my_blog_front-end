<script setup lang="ts">
/**
 * 悬浮状态栏 (Floating HUD) 组件
 * 
 * 特点：
 * - 极简设计，不与底部 Dock 功能重复
 * - 左侧：品牌标识 + 悬停动画
 * - 右侧：状态指示器 + CTA 按钮
 * - 智能背景：滚动时自动变深
 */

import { ref, computed } from 'vue'
import { useWindowScroll } from '@vueuse/core'
import { RouterLink } from 'vue-router'

// 监听滚动位置
const { y: scrollY } = useWindowScroll()

// 是否已滚动（超过 100px）
const isScrolled = computed(() => scrollY.value > 100)

// Logo 悬停状态
const isLogoHovered = ref(false)
</script>

<template>
  <header
    class="floating-header"
    :class="{ scrolled: isScrolled }"
  >
    <div class="header-content">
      <!-- 左侧：品牌标识 -->
      <RouterLink
        to="/"
        class="brand"
        @mouseenter="isLogoHovered = true"
        @mouseleave="isLogoHovered = false"
      >
        <span class="logo-icon" :class="{ spinning: isLogoHovered }">🍔</span>
        <span class="logo-text">
          <span class="logo-name">芝士牛肉香蕉汉堡的技术站点</span>
        </span>
      </RouterLink>


    </div>
  </header>
</template>

<style scoped>
/* ========== 主容器 ========== */
.floating-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 50;
  padding: 16px 24px;
  
  /* 默认：透明渐变背景 */
  background: linear-gradient(
    180deg,
    rgba(15, 23, 42, 0.8) 0%,
    rgba(15, 23, 42, 0.4) 50%,
    transparent 100%
  );
  
  transition: all 0.4s ease;
}

/* 滚动后：加深背景 + 模糊 */
.floating-header.scrolled {
  background: rgba(15, 23, 42, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

/* ========== 内容布局 ========== */
.header-content {
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* ========== 左侧：品牌标识 ========== */
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: white;
}

.logo-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.8);
  transition: transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.logo-icon.spinning {
  transform: rotate(360deg);
  color: #60a5fa;
}

.logo-text {
  position: relative;
  overflow: hidden;
}

.logo-name {
  font-size: 1.1rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: white;
  transition: all 0.3s ease;
}

.brand:hover .logo-name {
  color: #60a5fa;
}

@keyframes gradient-flow {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

/* ========== 响应式 ========== */
@media (max-width: 640px) {
  .floating-header {
    padding: 12px 16px;
  }
}
</style>
