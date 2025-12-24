<script setup lang="ts">
/**
 * FlashcardView - 闪卡视图组件
 * 实现堆叠卡片布局、点击翻转动画、已掌握/需复习操作
 */
import { ref, computed } from 'vue'
import gsap from 'gsap'
import type { Flashcard } from '@/types/learn'

const props = defineProps<{
  cards: Flashcard[]
}>()

const emit = defineEmits<{
  (e: 'complete'): void
  (e: 'restart'): void
}>()

// 卡片状态管理
const cardStack = ref<Flashcard[]>([...props.cards])
const masteredCards = ref<Flashcard[]>([])
const isFlipped = ref(false)
const isAnimating = ref(false)
const cardRef = ref<HTMLElement | null>(null)

const currentCard = computed(() => cardStack.value[0])
const remainingCount = computed(() => cardStack.value.length)
const masteredCount = computed(() => masteredCards.value.length)
const totalCount = computed(() => props.cards.length)
const isComplete = computed(() => cardStack.value.length === 0)

// 翻转卡片
function flipCard() {
  if (isAnimating.value) return
  isFlipped.value = !isFlipped.value
}

// 已掌握 - 向右滑出并移除
function handleMastered() {
  if (isAnimating.value || !currentCard.value) return
  
  isAnimating.value = true
  
  if (cardRef.value) {
    gsap.to(cardRef.value, {
      x: 300,
      opacity: 0,
      rotation: 15,
      duration: 0.4,
      ease: 'power2.in',
      onComplete: () => {
        masteredCards.value.push(cardStack.value.shift()!)
        isFlipped.value = false
        isAnimating.value = false
        
        if (isComplete.value) {
          emit('complete')
        } else {
          // 重置卡片位置
          gsap.fromTo(cardRef.value,
            { x: -50, opacity: 0, rotation: -5 },
            { x: 0, opacity: 1, rotation: 0, duration: 0.3, ease: 'power2.out' }
          )
        }
      }
    })
  }
}

// 需复习 - 向左滑出并移至底部
function handleReview() {
  if (isAnimating.value || !currentCard.value) return
  
  isAnimating.value = true
  
  if (cardRef.value) {
    gsap.to(cardRef.value, {
      x: -300,
      opacity: 0,
      rotation: -15,
      duration: 0.4,
      ease: 'power2.in',
      onComplete: () => {
        // 将当前卡片移到末尾
        const card = cardStack.value.shift()!
        cardStack.value.push(card)
        isFlipped.value = false
        isAnimating.value = false
        
        // 重置卡片位置
        gsap.fromTo(cardRef.value,
          { x: 50, opacity: 0, rotation: 5 },
          { x: 0, opacity: 1, rotation: 0, duration: 0.3, ease: 'power2.out' }
        )
      }
    })
  }
}
</script>

<template>
  <div class="flashcard-view glass-card">
    <div class="flashcard-header">
      <h2 class="flashcard-title">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
          <line x1="8" y1="21" x2="16" y2="21"/>
          <line x1="12" y1="17" x2="12" y2="21"/>
        </svg>
        记忆闪卡
      </h2>
      <div class="flashcard-stats">
        <span class="stat-item">
          <span class="stat-icon">✓</span>
          {{ masteredCount }}
        </span>
        <span class="stat-divider">/</span>
        <span class="stat-item">{{ totalCount }}</span>
      </div>
    </div>
    
    <!-- 卡片区域 -->
    <div v-if="!isComplete" class="card-area">
      <!-- 堆叠效果背景卡片 -->
      <div v-if="remainingCount > 2" class="stack-card stack-3"></div>
      <div v-if="remainingCount > 1" class="stack-card stack-2"></div>
      
      <!-- 当前卡片 -->
      <div
        ref="cardRef"
        class="flashcard"
        :class="{ flipped: isFlipped }"
        @click="flipCard"
      >
        <div class="card-inner">
          <div class="card-front">
            <p class="card-label">问题</p>
            <p class="card-content">{{ currentCard?.front }}</p>
            <p class="card-hint">点击翻转查看答案</p>
          </div>
          <div class="card-back">
            <p class="card-label">答案</p>
            <p class="card-content">{{ currentCard?.back }}</p>
          </div>
        </div>
      </div>
      
      <!-- 操作按钮 -->
      <div class="card-actions">
        <button 
          class="action-btn review-btn" 
          :disabled="isAnimating"
          @click="handleReview"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="1 4 1 10 7 10"/>
            <path d="M3.51 15a9 9 0 102.13-9.36L1 10"/>
          </svg>
          需复习
        </button>
        <button 
          class="action-btn mastered-btn" 
          :disabled="isAnimating"
          @click="handleMastered"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          已掌握
        </button>
      </div>
      
      <p class="remaining-hint">剩余 {{ remainingCount }} 张卡片</p>
    </div>
    
    <!-- 完成状态 -->
    <div v-else class="complete-state">
      <div class="complete-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
          <polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
      </div>
      <h3>复习完成</h3>
      <p>你已掌握 {{ masteredCount }} / {{ totalCount }} 个知识点</p>
      <button class="primary-btn" @click="emit('restart')">
        开始新的学习
      </button>
    </div>
  </div>
</template>

<style scoped>
.flashcard-view {
  padding: 1.5rem;
}

.flashcard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--glass-border);
}

.flashcard-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.flashcard-title svg {
  color: var(--accent);
}

.flashcard-stats {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 1rem;
  color: var(--text-secondary);
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.stat-icon {
  color: #22c55e;
}

.stat-divider {
  margin: 0 0.25rem;
}

/* 卡片区域 */
.card-area {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem 0;
}

/* 堆叠效果 */
.stack-card {
  position: absolute;
  width: 280px;
  height: 180px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--glass-border);
  border-radius: 1rem;
}

.stack-3 {
  top: 8px;
  transform: scale(0.92);
  opacity: 0.3;
}

.stack-2 {
  top: 4px;
  transform: scale(0.96);
  opacity: 0.5;
}

/* 闪卡 */
.flashcard {
  width: 300px;
  height: 200px;
  perspective: 1000px;
  cursor: pointer;
  position: relative;
  z-index: 10;
}

.card-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
  transform-style: preserve-3d;
}

.flashcard.flipped .card-inner {
  transform: rotateY(180deg);
}

.card-front,
.card-back {
  position: absolute;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 1.5rem;
  background: linear-gradient(145deg, rgba(63, 63, 70, 0.6), rgba(39, 39, 42, 0.8));
  border: 1px solid var(--glass-border);
  border-radius: 1rem;
  text-align: center;
}

.card-back {
  transform: rotateY(180deg);
  background: linear-gradient(145deg, rgba(59, 130, 246, 0.2), rgba(37, 99, 235, 0.3));
  border-color: rgba(59, 130, 246, 0.3);
}

.card-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.75rem;
}

.card-content {
  font-size: 1.1rem;
  color: var(--text-primary);
  line-height: 1.5;
}

.card-hint {
  position: absolute;
  bottom: 0.75rem;
  font-size: 0.75rem;
  color: var(--text-secondary);
  opacity: 0.7;
}

/* 操作按钮 */
.card-actions {
  display: flex;
  gap: 1rem;
  margin-top: 1.5rem;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  border-radius: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.review-btn {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #f87171;
}

.review-btn:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.5);
}

.mastered-btn {
  background: rgba(34, 197, 94, 0.1);
  border: 1px solid rgba(34, 197, 94, 0.3);
  color: #4ade80;
}

.mastered-btn:hover:not(:disabled) {
  background: rgba(34, 197, 94, 0.2);
  border-color: rgba(34, 197, 94, 0.5);
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.remaining-hint {
  margin-top: 1rem;
  font-size: 0.85rem;
  color: var(--text-secondary);
}

/* 完成状态 */
.complete-state {
  text-align: center;
  padding: 3rem 1rem;
}

.complete-icon {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1rem;
  background: rgba(34, 197, 94, 0.1);
  border-radius: 50%;
  color: #4ade80;
}

.primary-btn {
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

.primary-btn:hover {
  background: #2563eb;
}

.complete-state h3 {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}

.complete-state p {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
}

/* 响应式 */
@media (max-width: 640px) {
  .flashcard {
    width: 260px;
    height: 180px;
  }
  
  .stack-card {
    width: 240px;
    height: 160px;
  }
  
  .card-actions {
    flex-direction: column;
    width: 100%;
    max-width: 260px;
  }
  
  .action-btn {
    justify-content: center;
  }
}
</style>
