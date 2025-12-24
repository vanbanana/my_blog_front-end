<script setup lang="ts">
/**
 * ArtifactContainer - 制品容器组件
 * 包裹学习指南、测验、闪卡等交互元素，实现组件切换动画
 */
import { ref, watch, onMounted } from 'vue'
import gsap from 'gsap'
import LearningGuideView from './LearningGuideView.vue'
import QuizView from './QuizView.vue'
import FlashcardView from './FlashcardView.vue'
import type { LearningPhase, Quiz, Flashcard, QuizResult } from '@/types/learn'

const props = defineProps<{
  phase: LearningPhase
  guideContent: string
  quizData: Quiz | null
  flashcardData: Flashcard[] | null
  isLoading: boolean
}>()

const emit = defineEmits<{
  (e: 'regenerate'): void
  (e: 'start-quiz'): void
  (e: 'quiz-complete', result: QuizResult): void
  (e: 'start-flashcards'): void
  (e: 'flashcards-complete'): void
  (e: 'restart'): void
}>()

const containerRef = ref<HTMLElement | null>(null)
const currentView = ref<'guide' | 'quiz' | 'flashcards' | 'complete'>('guide')

// 根据 phase 确定当前视图
watch(() => props.phase, (newPhase) => {
  if (['generating_guide', 'guide_ready', 'generating_quiz'].includes(newPhase)) {
    animateTransition('guide')
  } else if (['quiz_active', 'quiz_complete', 'generating_flashcards'].includes(newPhase)) {
    animateTransition('quiz')
  } else if (newPhase === 'flashcards_active') {
    animateTransition('flashcards')
  } else if (newPhase === 'complete') {
    animateTransition('complete')
  }
}, { immediate: true })

function animateTransition(newView: typeof currentView.value) {
  if (currentView.value === newView) return
  
  if (containerRef.value) {
    gsap.to(containerRef.value, {
      opacity: 0,
      y: 10,
      duration: 0.2,
      ease: 'power2.in',
      onComplete: () => {
        currentView.value = newView
        gsap.fromTo(containerRef.value, 
          { opacity: 0, y: -10 },
          { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }
        )
      }
    })
  } else {
    currentView.value = newView
  }
}

onMounted(() => {
  if (containerRef.value) {
    gsap.fromTo(containerRef.value,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
    )
  }
})
</script>

<template>
  <div ref="containerRef" class="artifact-container">
    <!-- 学习指南视图 -->
    <LearningGuideView
      v-if="currentView === 'guide'"
      :content="guideContent"
      :is-loading="isLoading"
      :is-generating="phase === 'generating_guide'"
      @regenerate="emit('regenerate')"
      @start-quiz="emit('start-quiz')"
    />
    
    <!-- 测验视图 -->
    <QuizView
      v-else-if="currentView === 'quiz' && quizData"
      :quiz="quizData"
      :is-generating-flashcards="isLoading && phase === 'generating_flashcards'"
      @complete="emit('quiz-complete', $event)"
      @start-flashcards="emit('start-flashcards')"
    />
    
    <!-- 闪卡视图 -->
    <FlashcardView
      v-else-if="currentView === 'flashcards' && flashcardData"
      :cards="flashcardData"
      @complete="emit('flashcards-complete')"
      @restart="emit('restart')"
    />
    
    <!-- 完成视图 -->
    <div v-else-if="currentView === 'complete'" class="complete-view">
      <div class="complete-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
      </div>
      <h2>学习完成</h2>
      <p>恭喜你完成了本次学习</p>
      <button class="restart-btn" @click="emit('restart')">
        开始新的学习
      </button>
    </div>
    
    <!-- 加载状态 -->
    <div v-else-if="isLoading" class="loading-view glass-card">
      <div class="loading-spinner-large"></div>
      <p>正在生成内容...</p>
    </div>
  </div>
</template>

<style scoped>
.artifact-container {
  margin-top: 1rem;
}

.complete-view {
  padding: 3rem 2rem;
  text-align: center;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-radius: 0.75rem;
}

.complete-icon {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1.5rem;
  background: rgba(34, 197, 94, 0.1);
  border-radius: 50%;
  color: #4ade80;
}

.complete-view h2 {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}

.complete-view p {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
  font-size: 0.9rem;
}

.restart-btn {
  padding: 0.625rem 1.5rem;
  background: var(--accent);
  border: none;
  border-radius: 0.5rem;
  color: white;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.restart-btn:hover {
  background: #2563eb;
}

.loading-view {
  padding: 3rem 2rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.loading-spinner-large {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(59, 130, 246, 0.2);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-view p {
  color: var(--text-secondary);
}
</style>
