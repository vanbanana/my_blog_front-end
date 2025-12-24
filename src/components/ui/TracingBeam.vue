<script setup lang="ts">
/**
 * Inspira UI 风格 - Tracing Beam 组件
 * 阅读进度追踪光束效果
 */
import { ref, onMounted, onUnmounted } from 'vue'
import { cn } from '../../utils/cn'

defineProps<{
  class?: string
}>()

const containerRef = ref<HTMLDivElement | null>(null)
const beamHeight = ref(0)
const dotPosition = ref(0)
const isVisible = ref(false)

function updateBeam() {
  if (!containerRef.value) return
  
  const rect = containerRef.value.getBoundingClientRect()
  const scrollTop = window.scrollY
  const containerTop = rect.top + scrollTop
  const containerHeight = rect.height
  const viewportHeight = window.innerHeight
  
  // 计算阅读进度
  const scrollProgress = Math.max(0, Math.min(1, 
    (scrollTop - containerTop + viewportHeight * 0.3) / containerHeight
  ))
  
  beamHeight.value = scrollProgress * 100
  dotPosition.value = Math.min(scrollProgress * containerHeight, containerHeight - 20)
  
  // 当开始滚动时显示光束
  isVisible.value = scrollProgress > 0.01
}

onMounted(() => {
  window.addEventListener('scroll', updateBeam, { passive: true })
  updateBeam()
})

onUnmounted(() => {
  window.removeEventListener('scroll', updateBeam)
})
</script>

<template>
  <div
    ref="containerRef"
    :class="cn('relative', $props.class)"
  >
    <!-- 光束轨道 -->
    <div class="beam-track" :class="{ visible: isVisible }">
      <!-- 背景轨道 -->
      <div class="track-bg" />
      
      <!-- 发光光束 -->
      <div 
        class="beam-glow"
        :style="{ height: `${beamHeight}%` }"
      >
        <!-- 光晕效果 -->
        <div class="beam-blur" />
      </div>
      
      <!-- 追踪点 -->
      <div
        class="tracking-dot"
        :style="{ top: `${dotPosition}px` }"
      >
        <!-- 脉冲效果 -->
        <div class="dot-pulse" />
        <!-- 内核 -->
        <div class="dot-core" />
      </div>
    </div>
    
    <!-- 内容区域 -->
    <div class="beam-content">
      <slot />
    </div>
  </div>
</template>

<style scoped>
/* 光束轨道容器 */
.beam-track {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  opacity: 0;
  transition: opacity 0.5s ease;
}

.beam-track.visible {
  opacity: 1;
}

@media (min-width: 768px) {
  .beam-track {
    left: -24px;
  }
}

/* 背景轨道 */
.track-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(63, 63, 70, 0.3) 10%,
    rgba(63, 63, 70, 0.3) 90%,
    transparent 100%
  );
  border-radius: 2px;
}

/* 发光光束 */
.beam-glow {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  background: linear-gradient(
    to bottom,
    #3b82f6 0%,
    #60a5fa 50%,
    transparent 100%
  );
  border-radius: 2px;
  transition: height 0.1s ease-out;
}

/* 光晕模糊效果 */
.beam-blur {
  position: absolute;
  inset: -2px;
  background: linear-gradient(
    to bottom,
    rgba(59, 130, 246, 0.6) 0%,
    rgba(96, 165, 250, 0.4) 50%,
    transparent 100%
  );
  filter: blur(6px);
  border-radius: 4px;
}

/* 追踪点 */
.tracking-dot {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 12px;
  height: 12px;
  transition: top 0.1s ease-out;
}

/* 脉冲效果 */
.dot-pulse {
  position: absolute;
  inset: -4px;
  background: rgba(59, 130, 246, 0.4);
  border-radius: 50%;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 0.6;
  }
  50% {
    transform: scale(1.5);
    opacity: 0;
  }
}

/* 点核心 */
.dot-core {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%);
  border-radius: 50%;
  box-shadow: 
    0 0 12px rgba(59, 130, 246, 0.8),
    0 0 24px rgba(59, 130, 246, 0.4);
}

/* 内容区域 */
.beam-content {
  padding-left: 0;
}

@media (min-width: 768px) {
  .beam-content {
    padding-left: 0;
  }
}
</style>
